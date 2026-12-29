# The Fast and the Furious: Drift (Raw Thrills) arcade repair notes

How I got a sit-down *The Fast and the Furious: Drift* cabinet (Raw Thrills, 2007, often called "Tokyo Drift") running again, with sound, after its CMOS battery died.

**Short version:** the coin battery on the Dell motherboard went flat and the BIOS forgot its settings. That stopped the PC at a boot error, and it also left Windows XP Embedded with a broken sound setup. A new CR2032, a few BIOS settings, a startup file and a clean reinstall of the SigmaTel audio device fixed it.

These are notes from one machine, not official documentation. Yours may differ.

## Find your symptom

| What you see | Go to |
|---|---|
| "System battery voltage is low", "CMOS Time Not Set", "Diskette drive 0 seek failure", "Keyboard Failure" | [1. Battery and BIOS](#1-battery-and-bios) |
| Windows desktop with the Raw Thrills "Loading... Please Wait" background, and the game never starts | [2. Game does not start](#2-game-does-not-start) |
| "This application has failed to start because granny2.dll was not found" | [2. Game does not start](#2-game-does-not-start) |
| Screen goes black a couple of minutes after the game closes | [3. Black screen](#3-black-screen) |
| The PC boots without the cabinet's power adapter, but not with it | [3. Black screen](#3-black-screen) |
| No sound, and "There are no active mixer devices available" | [4. No sound](#4-no-sound) |

## The machine

- Dell desktop PC with an AMD processor, NVIDIA nForce chipset and ATI Radeon HD 2400 XT
- SigmaTel High Definition Audio (`HDAUDIO\FUNC_01&VEN_8384&DEV_7690&SUBSYS_102801EC`)
- Windows XP Embedded, Service Pack 3
- Raw Thrills I/O board, connected by USB
- What appears to be the security dongle, in line on the parallel port
- The original monitor had already been replaced with an LCD

## Safety

- Unplug the cabinet before touching any wiring. The transformer area has exposed terminals that may carry wall voltage.
- If your cabinet still has a tube (CRT) monitor, stay away from its chassis and the thick high-voltage wire. It can hold a lethal charge even when unplugged.
- Do not open the PC's power supply.
- Photograph every cable before you unplug it, and do not lose the dongle.

## 1. Battery and BIOS

1. Unplug the cabinet and replace the **CR2032** on the Dell motherboard.
2. Plug in a USB keyboard, power on and press **F2**.
3. Set the following. The names may vary:

| Setting | Value |
|---|---|
| Date and time | Current |
| Diskette Drive | Off |
| Keyboard Errors | Do Not Report |
| AC Recovery | On |

4. Press **Esc** and choose **Save/Exit**.

AC Recovery makes the PC turn on as soon as it gets power. The cabinet needs this, because the PC's front power button is not connected (see [section 3](#3-black-screen)). "Diskette drive 0" is the floppy drive, not the hard drive, so that message is harmless.

**Newer cabinets:** the manual for Raw Thrills' later *Fast & Furious* cabinet warns you not to enter the BIOS at all. Check the manual for your exact model first.

## 2. Game does not start

Windows loaded, but it stayed on the desktop. The "Loading... Please Wait" picture is only the wallpaper.

The game program is `C:\WINDOWS\system32\sdaemon.exe`, but it has to be started **from the game folder**, `C:\rawart`. Started from anywhere else, it complains that `granny2.dll` is missing. The file is not missing, so do not download one.

Open `cmd` and run:

```bat
cd /d C:\rawart
C:\WINDOWS\system32\sdaemon.exe
```

To start it automatically, I put those two lines in a file called `game.bat` here:

```text
C:\Documents and Settings\All Users\Start Menu\Programs\Startup\game.bat
```

I never found out how the game was originally launched, or why that stopped working. If you know, please [get in touch](https://skyhoffert.com/contact.html).

**To reach the desktop without starting the game,** hold **Shift** while Windows shows its "personal settings" message. Holding it earlier did not work for me.

## 3. Black screen

### The watchdog

If the game stops running, the PC resets a couple of minutes later. I believe this is the cabinet's watchdog, which reboots the PC when it stops hearing from the game. [A technician on the KLOV forums describes how it works](https://forums.arcade-museum.com/threads/raw-thrills-pc-wiring-question.422167/).

**Do not close the game or Alt+Tab out of it.** Use the Shift trick above when you need the desktop.

### PC will not turn on in the cabinet

This was the hard one. With the cabinet's power adapter removed, the PC booted fine from its front power switch. With the adapter in place, it would not boot at all.

The cause was the BIOS power-on setting. The PC was set to start only from the power button on the front of the Dell. In the cabinet, that button does nothing: the adapter on the motherboard's power connector, which also powers the Raw Thrills I/O board, does not wire it up. The PC has to turn on by itself when the cabinet switch gives it power.

The fix is to set **AC Recovery** to **On** (see [section 1](#1-battery-and-bios)), so the PC turns on whenever power comes back. If it still does not start, reseat the 24-pin power adapter inside the PC and the white Molex plug on its back bracket.

**Testing the PC by itself:** the cabinet uses an adapter between the Dell power supply and the motherboard. With the cabinet plug disconnected, the PC would not start. To test it on a bench, unplug the adapter and connect the power supply directly to the motherboard. Put the adapter back afterward, because it also powers the I/O board.

## 4. No sound

**Symptoms**

- No sound from the cabinet, or from headphones in the PC's green jack
- `sndvol32` says "There are no active mixer devices available"
- Device Manager says the SigmaTel device is working properly
- `net start sysaudio` and `net start wdmaud` fail with **System error 1058**

**What seems to have happened**

After the BIOS reset, the sound controller reported a different subsystem ID (`1F911028` instead of `1F951028`). Windows treated it as new hardware and installed a second copy of the SigmaTel device, and the old copy stayed behind as a hidden "ghost".

**What fixed it**

1. Start Windows without the game (hold **Shift**).
2. In `cmd`, open Device Manager so that it shows ghost devices:

   ```bat
   set devmgr_show_nonpresent_devices=1
   start devmgmt.msc
   ```

3. Choose **View > Show hidden devices** and open **Sound, video and game controllers**.
4. If there are two SigmaTel entries, uninstall the **faded** one.
5. Uninstall the remaining **SigmaTel High Definition Audio CODEC** and restart. Windows reinstalls it by itself.
6. Run `sndvol32`. If you still get the mixer error, run the Dell audio installer that Raw Thrills left on the drive, then restart:

   ```text
   C:\WINDOWS\system32\R132395\setup.exe
   ```

7. When the volume sliders open, make sure nothing is muted, then start the game normally.

Do not run the installer straight after uninstalling the device. It stops with "Device Object not present". Restart first.

**What did not fix it on its own**

- Restarting the Windows Audio service
- Checking the `Drivers32` registry entries, which were correct
- Re-registering `sysaudio`, `kmixer` and `wdmaud`
- Removing only the ghost device
- Reinstalling only the sysaudio and wdmaud devices

I did some of these before the final fix, so I cannot rule out that they helped.

## Back up the drive

The game lives on an old hard drive, so image it while it still works. The best option is a full disk image made on another computer with Clonezilla or `ddrescue`. Copying the files alone will not give you a bootable drive.

This copy of XP Embedded is missing some standard tools. `xcopy`, `sc`, `shutdown` and Event Viewer were not there, and batch files that redirected output to `NUL` failed.

## Handy facts

| Item | Value |
|---|---|
| Game folder | `C:\rawart` |
| Game program | `C:\WINDOWS\system32\sdaemon.exe` |
| Settings, audits and error log | `D:\` (see `D:\errorlog.txt`) |
| Installed memory | 1 GB |
| Power supply | Dell L280P-01 (part MH596) |
| USB HID device, possibly the I/O board | `0483:0003` |
| USB device labeled USBWD, probably the watchdog | `0C70:0774` |

## Links

- [Drift operator's manual (Betson)](https://www.betsonparts.com/downloads/dl/file/id/134/the_fast_and_the_furious_drift.pdf)
- [KLOV thread: Tokyo Drift with a bad CMOS battery](https://forums.arcade-museum.com/threads/fast-and-furious-tokyo-drift.519300/)
- [TechSpot thread: ghost devices and SigmaTel audio](https://www.techspot.com/community/topics/dell-latitude-d610-audio-not-working-sigmatel-9751.70173/)

## What is next

I have not decided what comes next. One option is to replace the old PC with a modern Linux machine and write my own software for the cabinet's wheel, pedals and lights. The other is to mod the existing game, for example with new tracks or cars. If you have worked out the I/O board's USB messages or the game's file formats, please [get in touch](https://skyhoffert.com/contact.html).

These notes do not include any game files or drivers. The game and its trademarks belong to their owners.
