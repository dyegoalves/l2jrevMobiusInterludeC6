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
package handlers.usercommandhandlers;

import org.l2jmobius.commons.threads.ThreadPool;
import org.l2jmobius.gameserver.ai.CtrlIntention;
import org.l2jmobius.gameserver.enums.TeleportWhereType;
import org.l2jmobius.gameserver.handler.IUserCommandHandler;
import org.l2jmobius.gameserver.model.actor.Player;
import org.l2jmobius.gameserver.network.SystemMessageId;
import org.l2jmobius.gameserver.network.serverpackets.ActionFailed;
import org.l2jmobius.gameserver.network.serverpackets.MagicSkillUse;
import org.l2jmobius.gameserver.network.serverpackets.SetupGauge;
import org.l2jmobius.gameserver.taskmanager.GameTimeTaskManager;
import org.l2jmobius.gameserver.util.Broadcast;

/**
 * GoCity user command (client id 114). Teleports the player to town after 5 seconds.
 */
public class GoCity implements IUserCommandHandler
{
	private static final int[] COMMAND_IDS =
	{
		114
	};

	private static final int TELEPORT_DELAY = 5000;

	@Override
	public boolean useUserCommand(int id, Player player)
	{
		if (player.isRegisteredOnEvent())
		{
			player.sendPacket(ActionFailed.STATIC_PACKET);
			return false;
		}
		if (player.isJailed())
		{
			player.sendMessage("You cannot use this function while you are jailed.");
			return false;
		}
		if (player.isInOlympiadMode())
		{
			player.sendPacket(SystemMessageId.YOU_CANNOT_USE_THAT_SKILL_IN_A_GRAND_OLYMPIAD_GAMES_MATCH);
			return false;
		}
		if (player.isCastingNow() || player.isMovementDisabled() || player.isMuted() || player.isAlikeDead() || player.inObserverMode())
		{
			return false;
		}
		
		player.sendMessage("Go city: " + (TELEPORT_DELAY / 1000) + " seconds.");
		player.forceIsCasting(GameTimeTaskManager.getInstance().getGameTicks() + (TELEPORT_DELAY / GameTimeTaskManager.MILLIS_IN_TICK));
		
		player.getAI().setIntention(CtrlIntention.AI_INTENTION_IDLE);
		player.setTarget(player);
		player.disableAllSkills();
		
		Broadcast.toSelfAndKnownPlayersInRadius(player, new MagicSkillUse(player, 1050, 1, TELEPORT_DELAY, 0), 900);
		player.sendPacket(new SetupGauge(player.getObjectId(), 0, TELEPORT_DELAY));
		
		player.setSkillCast(ThreadPool.schedule(() ->
		{
			if (player.isDead())
			{
				return;
			}
			player.setIn7sDungeon(false);
			player.enableAllSkills();
			player.setCastingNow(false);
			player.setInstanceId(0);
			player.teleToLocation(TeleportWhereType.TOWN);
		}, TELEPORT_DELAY));
		return true;
	}

	@Override
	public int[] getUserCommandList()
	{
		return COMMAND_IDS;
	}
}
