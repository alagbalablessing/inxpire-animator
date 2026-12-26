; InXpire Animator installer: for this user only, so it never asks for an administrator
Unicode true
ManifestDPIAware true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!define NAME "InXpire Animator"
!ifndef VER
  !define VER "1.0.0"
!endif
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\InXpireAnimator"
Name "${NAME}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\${NAME}"
InstallDirRegKey HKCU "Software\InXpireAnimator" "Dir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
BrandingText "InXpire Animator by InspiredDZN"
VIProductVersion "${VER}.0"
VIAddVersionKey "ProductName" "${NAME}"
VIAddVersionKey "CompanyName" "InspiredDZN"
VIAddVersionKey "FileDescription" "${NAME} Setup"
VIAddVersionKey "FileVersion" "${VER}"
VIAddVersionKey "LegalCopyright" "InspiredDZN"
!define MUI_ICON "icon\icon.ico"
!define MUI_UNICON "icon\icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${NAME}.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Open InXpire Animator now"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!include "WinVer.nsh"
!include "x64.nsh"
Function .onInit
  ${IfNot} ${AtLeastWin10}
    MessageBox MB_ICONSTOP "InXpire Animator needs Windows 10 or 11. On an older computer, use the website version in Chrome."
    Abort
  ${EndIf}
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "InXpire Animator needs a 64-bit Windows. On this computer, use the website version in Chrome."
    Abort
  ${EndIf}
FunctionEnd
Section "Install"
  nsExec::Exec 'taskkill /IM "${NAME}.exe" /F'
  Sleep 500
  ; an older version of this app is there: clear its files first. Any other folder is left alone
  ${If} ${FileExists} "$INSTDIR\${NAME}.exe"
    RMDir /r "$INSTDIR\resources"
    RMDir /r "$INSTDIR\locales"
  ${EndIf}
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$SMPROGRAMS\${NAME}.lnk" "$INSTDIR\${NAME}.exe"
  CreateShortCut "$DESKTOP\${NAME}.lnk" "$INSTDIR\${NAME}.exe"
  WriteRegStr HKCU "Software\InXpireAnimator" "Dir" "$INSTDIR"
  WriteRegStr HKCU "Software\Classes\.inxpire" "" "InXpire.Project"
  WriteRegStr HKCU "Software\Classes\InXpire.Project" "" "InXpire project"
  WriteRegStr HKCU "Software\Classes\InXpire.Project\DefaultIcon" "" "$INSTDIR\${NAME}.exe,0"
  WriteRegStr HKCU "Software\Classes\InXpire.Project\shell\open\command" "" '"$INSTDIR\${NAME}.exe" "%1"'
  WriteRegStr HKCU "Software\Classes\.inxfig" "" "InXpire.Project"
  WriteRegStr HKCU "Software\Classes\.inxpreset" "" "InXpire.Preset"
  WriteRegStr HKCU "Software\Classes\InXpire.Preset" "" "InXpire preset"
  WriteRegStr HKCU "Software\Classes\InXpire.Preset\DefaultIcon" "" "$INSTDIR\${NAME}.exe,0"
  WriteRegStr HKCU "Software\Classes\InXpire.Preset\shell\open\command" "" '"$INSTDIR\${NAME}.exe" "%1"'
  WriteRegStr HKCU "${KEY}" "DisplayName" "${NAME}"
  DeleteRegValue HKCU "${KEY}" "DisplayVersion"
  WriteRegStr HKCU "${KEY}" "Publisher" "InspiredDZN"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\${NAME}.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
Section "Uninstall"
  nsExec::Exec 'taskkill /IM "${NAME}.exe" /F'
  Sleep 500
  ; only the app's own files: saved projects stay in the person's own data folder
  Delete "$INSTDIR\${NAME}.exe"
  Delete "$INSTDIR\*.dll"
  Delete "$INSTDIR\*.pak"
  Delete "$INSTDIR\*.bin"
  Delete "$INSTDIR\*.dat"
  Delete "$INSTDIR\*.json"
  Delete "$INSTDIR\LICENSE"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\version"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\${NAME}.lnk"
  Delete "$DESKTOP\${NAME}.lnk"
  DeleteRegKey HKCU "${KEY}"
  DeleteRegKey HKCU "Software\InXpireAnimator"
  DeleteRegKey HKCU "Software\Classes\InXpire.Project"
  DeleteRegKey HKCU "Software\Classes\.inxpire"
  DeleteRegKey HKCU "Software\Classes\.inxfig"
  DeleteRegKey HKCU "Software\Classes\.inxpreset"
  DeleteRegKey HKCU "Software\Classes\InXpire.Preset"
SectionEnd
