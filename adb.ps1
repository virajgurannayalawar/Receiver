$adb = "D:\development\android_sdk\platform-tools\adb.exe"

& $adb kill-server
& $adb devices
Start-Sleep -Seconds 5
& $adb reverse tcp:3000 tcp:3000
& $adb reverse tcp:5001 tcp:5001