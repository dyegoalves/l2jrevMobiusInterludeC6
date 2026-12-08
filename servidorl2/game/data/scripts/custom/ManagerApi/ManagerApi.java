package custom.ManagerApi;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.logging.Level;
import java.util.logging.Logger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import org.l2jmobius.commons.threads.ThreadPool;
import org.l2jmobius.gameserver.model.World;
import org.l2jmobius.gameserver.model.actor.Player;
import org.l2jmobius.gameserver.network.Disconnection;
import org.l2jmobius.gameserver.network.serverpackets.LeaveWorld;

/**
 * API HTTP interna para integracao do L2 Manager com o GameServer.
 * Escuta apenas na rede interna Docker; exige MANAGER_API_TOKEN.
 */
public class ManagerApi
{
	private static final Logger LOGGER = Logger.getLogger(ManagerApi.class.getName());
	private static final Pattern CHAR_ID_PATTERN = Pattern.compile("\"charId\"\\s*:\\s*(\\d+)");
	private static final int DEFAULT_PORT = 8091;
	private static final int MAX_BODY_BYTES = 8192;
	
	private static HttpServer server;
	private static String apiToken;
	
	public static void main(String[] args)
	{
		start();
	}
	
	private static synchronized void start()
	{
		if (server != null)
		{
			return;
		}
		
		apiToken = System.getenv("MANAGER_API_TOKEN");
		if ((apiToken == null) || apiToken.isBlank())
		{
			LOGGER.warning("ManagerApi desabilitada: MANAGER_API_TOKEN nao configurado.");
			return;
		}
		
		int port = DEFAULT_PORT;
		final String portEnv = System.getenv("MANAGER_API_PORT");
		if ((portEnv != null) && !portEnv.isBlank())
		{
			try
			{
				port = Integer.parseInt(portEnv.trim());
			}
			catch (NumberFormatException e)
			{
				LOGGER.warning("MANAGER_API_PORT invalida (" + portEnv + "), usando " + DEFAULT_PORT);
			}
		}
		
		try
		{
			server = HttpServer.create(new InetSocketAddress(port), 0);
			server.createContext("/api/chars/kick", ManagerApi::handleKick);
			server.setExecutor(Executors.newFixedThreadPool(2, r ->
			{
				final Thread t = new Thread(r, "ManagerApi");
				t.setDaemon(true);
				return t;
			}));
			server.start();
			LOGGER.info("ManagerApi iniciada na porta interna " + port);
		}
		catch (IOException e)
		{
			LOGGER.log(Level.SEVERE, "Falha ao iniciar ManagerApi na porta " + port, e);
		}
	}
	
	private static void handleKick(HttpExchange exchange) throws IOException
	{
		try
		{
			if (!"POST".equalsIgnoreCase(exchange.getRequestMethod()))
			{
				sendJson(exchange, 405, "{\"error\":\"metodo nao permitido\"}");
				return;
			}
			
			if (!isAuthorized(exchange))
			{
				sendJson(exchange, 401, "{\"error\":\"nao autorizado\"}");
				return;
			}
			
			final String body = readBody(exchange.getRequestBody());
			final Matcher matcher = CHAR_ID_PATTERN.matcher(body);
			if (!matcher.find())
			{
				sendJson(exchange, 400, "{\"error\":\"charId invalido\"}");
				return;
			}
			
			final int charId;
			try
			{
				charId = Integer.parseInt(matcher.group(1));
			}
			catch (NumberFormatException e)
			{
				sendJson(exchange, 400, "{\"error\":\"charId invalido\"}");
				return;
			}
			
			if (charId <= 0)
			{
				sendJson(exchange, 400, "{\"error\":\"charId invalido\"}");
				return;
			}
			
			final CompletableFuture<String> future = new CompletableFuture<>();
			ThreadPool.execute(() ->
			{
				try
				{
					final Player player = World.getInstance().getPlayer(charId);
					if (player == null)
					{
						future.complete(null);
						return;
					}
					
					final String name = player.getName();
					Disconnection.of(player).defaultSequence(LeaveWorld.STATIC_PACKET);
					LOGGER.info("ManagerApi: personagem desconectado charId=" + charId + " name=" + name);
					future.complete(name);
				}
				catch (Throwable t)
				{
					future.completeExceptionally(t);
				}
			});
			
			final String name = future.get(5, TimeUnit.SECONDS);
			if (name == null)
			{
				sendJson(exchange, 404, "{\"error\":\"personagem nao esta online\"}");
				return;
			}
			
			sendJson(exchange, 200, "{\"ok\":true,\"charId\":" + charId + ",\"name\":\"" + escapeJson(name) + "\"}");
		}
		catch (Exception e)
		{
			LOGGER.log(Level.WARNING, "ManagerApi erro em /api/chars/kick", e);
			sendJson(exchange, 500, "{\"error\":\"erro interno no GameServer\"}");
		}
	}
	
	private static boolean isAuthorized(HttpExchange exchange)
	{
		String token = exchange.getRequestHeaders().getFirst("X-Api-Token");
		if ((token == null) || token.isBlank())
		{
			final String auth = exchange.getRequestHeaders().getFirst("Authorization");
			if ((auth != null) && auth.startsWith("Bearer "))
			{
				token = auth.substring(7).trim();
			}
		}
		if ((token == null) || (apiToken == null))
		{
			return false;
		}
		return MessageDigest.isEqual(
			token.getBytes(StandardCharsets.UTF_8),
			apiToken.getBytes(StandardCharsets.UTF_8)
		);
	}
	
	private static String readBody(InputStream in) throws IOException
	{
		final byte[] buf = in.readNBytes(MAX_BODY_BYTES);
		return new String(buf, StandardCharsets.UTF_8);
	}
	
	private static void sendJson(HttpExchange exchange, int status, String json) throws IOException
	{
		final byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
		exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
		exchange.sendResponseHeaders(status, bytes.length);
		try (OutputStream out = exchange.getResponseBody())
		{
			out.write(bytes);
		}
	}
	
	private static String escapeJson(String value)
	{
		return value.replace("\\", "\\\\").replace("\"", "\\\"");
	}
}
