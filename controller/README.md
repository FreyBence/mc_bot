# Optional Windows game server controller

Use this controller when one Windows machine can run either ARK or Minecraft
but lacks the resources to run both. Both Discord bots can stay online.
The controller denies conflicting starts and leaves the running game alone.

[game-gate.ps1](game-gate.ps1) is a reference copy. The Minecraft bot never searches
this folder for a controller. Editing this copy leaves the installed script unchanged.

## Set up a shared host

1. Copy the script into a separate folder beside the Minecraft project.
   The example below uses the Desktop as the common parent.

   ```text
   Desktop/
     ark server/
     game-controller/
       game-gate.ps1              (installed)
     mc server/
       bot.cjs
       controller/game-gate.ps1   (reference)
   ```

2. Check the installed script's process detection. It recognizes ARK by
   the process name `ArkAscendedServer` and Minecraft by a `java.exe` or
   `javaw.exe` executable under the sibling `mc server` directory. If you
   use another folder name or a system Java installation, adapt the detection
   before relying on it. A shared Java installation may also run unrelated apps.
3. Set the same absolute path in **both bots'** local `.env` files. Replace
   `YourName` with the Windows account name. Use only a trusted script since
   each bot executes it with its own Windows permissions.

   ```dotenv
   GAME_START_CONTROLLER=C:/Users/YourName/Desktop/game-controller/game-gate.ps1
   ```

4. Restart both bots when the games are stopped. Each bot must implement the
   controller check. Setting the variable alone has no effect on a bot that
   does not read it. No background service is required.

## Verify or disable

With Minecraft running, request `!start` in the ARK bot's channel. Expect a
message asking you to stop Minecraft. Once Minecraft has fully exited, ARK
can start. Repeat in the opposite direction to check the Minecraft bot.
ARK's `!create_map` also uses the controller because it starts a temporary server.
Running `Minecraft Only.cmd`, `launch.cjs` directly, or a game executable bypasses the check.

**A missing script disables protection.** An unset, blank or nonexistent path
allows that bot to start independently. Check both paths if a start unexpectedly
succeeds. To disable intentionally, clear the setting in both bots and restart
them. If the script exists but fails to grant permission, the start is denied.

## How a bot requests permission

The [Minecraft bot](../bot.cjs) calls `guardedStart()` before spawning
the game. A compatible bot runs the installed script with PowerShell, redirects
stdin and stdout, and reads the first output line.

- Only `ALLOW` from a still-running controller permits a launch. Any other
  message explains the denial. Treat an empty response as a failed check.
- Keep stdin open until the game process has been created. Close it even if
  creation fails. This releases the Windows mutex that prevents simultaneous
  requests from both passing the process check.
- Later requests check the actual game processes. The previous bot does
  not need to remain connected for an existing game to be detected.
