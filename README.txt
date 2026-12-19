BETTER MC  |  BMC5 v54  |  Minecraft Java 1.21.1  |  NeoForge 21.1.234

This repository contains the launcher, Discord bot, manifest and server icon.
Supply node.exe, the Java runtime expected by launch.cjs and a configured
NeoForge server with the matching mods before launching.

Discord setup
Enable Message Content Intent in the Discord Developer Portal under Bot.
Replies including the public IP are visible to everyone in the selected channel.
1. If .env is missing, copy .env.example to .env and fill in the settings.
2. Nonempty .env values override saved credentials. Application ID and public
   key are optional. If supplied, both are checked against Discord at startup.
3. Double-click Discord Bot.cmd. Tokens in .env are plain text. For encrypted
   storage, leave DISCORD_TOKEN and GUILD_ID blank and run "Discord Bot.cmd" -Reset
   from Command Prompt. Never share .env or bot.xml.
4. Open the invite link printed in the window and authorize it for that server.
   If the first run ends with Missing Access, launch Discord Bot.cmd again.
   Allow View Channel and Send Messages in the control channel.
5. Keep the bot window open. Any server member can run !select-this-channel
   in a text channel, then !start. Wait for the ready message before joining.
   !stop saves and closes Minecraft only when no players are online.
   Wait for confirmation before exiting.
   To move controls, run !select-this-channel in the new channel. Commands in
   other channels are ignored.

Standalone use
Double-click Minecraft Only.cmd instead of starting from Discord. Type stop
in that console to save and shut down. The bot controls only its own process.
Keep the PC awake. Do not run two copies. Back up server/world while stopped.

Connections
Install the matching v54 client from https://www.curseforge.com/minecraft/modpacks/better-mc-neoforge-bmc5/files/9359712
Host computer  localhost:27015
Home network   <server LAN IP>:27015
Internet       <current public IP>:27015
For internet access, reserve the server's LAN IP and forward TCP 27015 to it.
Windows Firewall is scoped to the bundled Java executable. If you move this
folder, run Allow Minecraft Firewall.cmd as administrator from the new path.
Online authentication is enabled. Anyone with a compatible account and pack
can join by default. For a private world, use the standalone console to run
whitelist add PlayerName for each player, then whitelist on and stop.

Maintenance
server/user_jvm_args.txt sets the Java heap to 2-8 GB. See server/logs/latest.log
for diagnostics. This is a server adapted from the v54 client manifest.
Client mods set aside during setup are in disabled. Leave them on player PCs.

!show displays status and the public IP and port in the selected channel for all members. It checks ipify for the current address and labels the saved address if the lookup fails. For standalone launches it checks whether the local TCP port is open.


Optional shared host controller
See controller/README.md to prevent Minecraft and ARK from starting together on Windows.
