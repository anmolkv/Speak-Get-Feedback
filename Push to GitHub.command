#!/bin/bash
# Sends this folder to github.com/anmolkv/Speak-Get-Feedback (create the empty repo on GitHub first).
cd "$(dirname "$0")"
if [ ! -d .git ]; then
  git init -b main
  git config user.name "Anmol Kr. Verma"
  git config user.email "anmolkv2004@gmail.com"
  git remote add origin https://github.com/anmolkv/Speak-Get-Feedback.git
fi
git add -A
git commit -m "Speak & Get Feedback: spoken delivery scoring tool" || echo "Nothing new to commit."
git push -u origin main && echo "Done: https://github.com/anmolkv/Speak-Get-Feedback"
echo "You can close this window."
