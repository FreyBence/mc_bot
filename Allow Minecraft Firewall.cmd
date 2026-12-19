@echo off
netsh advfirewall firewall add rule name="Better MC NeoForge TCP 27015" dir=in action=allow protocol=TCP localport=27015 program="%~dp0jdk-21.0.13.1+2-jre\bin\java.exe"
pause
