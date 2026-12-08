/*
 * This file is part of the L2J Mobius project.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */
package handlers.bypasshandlers;

import org.l2jmobius.gameserver.handler.IBypassHandler;
import org.l2jmobius.gameserver.handler.UserCommandHandler;
import org.l2jmobius.gameserver.model.actor.Creature;
import org.l2jmobius.gameserver.model.actor.Player;
import org.l2jmobius.gameserver.network.serverpackets.NpcHtmlMessage;

/**
 * Bypass buttons of the server commands window (/cmdmenu).
 */
public class CmdMenuBypass implements IBypassHandler
{
	private static final String[] COMMANDS =
	{
		"cmdmenu",
		"cmdmenu_gocity",
		"cmdmenu_unstuck",
		"cmdmenu_loc",
		"cmdmenu_time",
		"cmdmenu_partyinfo"
	};

	@Override
	public boolean useBypass(String command, Player player, Creature target)
	{
		final String cmd = command.split(" ")[0];
		switch (cmd)
		{
			case "cmdmenu":
			{
				final NpcHtmlMessage html = new NpcHtmlMessage();
				html.setFile(player, "data/html/cmdmenu.htm");
				player.sendPacket(html);
				return true;
			}
			case "cmdmenu_gocity":
			{
				return UserCommandHandler.getInstance().getHandler(114).useUserCommand(114, player);
			}
			case "cmdmenu_unstuck":
			{
				return UserCommandHandler.getInstance().getHandler(52).useUserCommand(52, player);
			}
			case "cmdmenu_loc":
			{
				return UserCommandHandler.getInstance().getHandler(0).useUserCommand(0, player);
			}
			case "cmdmenu_time":
			{
				return UserCommandHandler.getInstance().getHandler(77).useUserCommand(77, player);
			}
			case "cmdmenu_partyinfo":
			{
				return UserCommandHandler.getInstance().getHandler(81).useUserCommand(81, player);
			}
		}
		return false;
	}

	@Override
	public String[] getBypassList()
	{
		return COMMANDS;
	}
}
