export PATH=$HOME/.blood-win/bin:$HOME/.blood-win/llvm/bin:$PATH BLOOD_CC=$(cygpath -m ~/.blood-win/llvm/bin/clang.exe) VCToolsInstallDir=$(cygpath -m ~/.blood-win/msvc) BLOOD_JOBS=4 LOCALAPPDATA=$(cygpath -m ~/.blood-win/cache) BLOOD_TEST_TIMEOUT_MS=120000

# Builds give way to whatever else this PC is doing.
blood() { nice -n 10 "$HOME/.blood-win/bin/blood" "$@"; }
export -f blood
