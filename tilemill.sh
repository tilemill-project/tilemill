#!/bin/bash

# Source bash profile just in case they have not done that between installing nvm/npm and this.
source ${HOME}/.bash_profile

info=`tput setaf 6`;error=`tput setaf 1`;success=`tput setaf 2`;reset=`tput sgr0` # Colors for text

# Check Node version is in the supported range rather than forcing one via nvm,
# since nvm's "Node 20" can resolve to a mismatched-architecture build (e.g. an
# x64 install running under Rosetta on Apple Silicon) instead of whatever the
# user's shell already has active.
if ! command -v node >/dev/null 2>&1; then
    echo "${error}Warning: could not find Node.js on your PATH. TileMill requires Node 20-24.${reset}"
else
    node_version=$(node -v)
    node_major=$(echo "${node_version}" | sed -E 's/^v([0-9]+)\..*/\1/')
    if (( node_major < 20 || node_major > 24 )); then
        echo "${error}Warning: detected Node.js ${node_version}, but TileMill expects Node 20-24. You may run into issues.${reset}"
    fi
fi

echo "${info}This script will run the TileMill server. You will need to leave this server running while you are using TileMill. When you are finished using TileMill you can shutdown the server by holding the control key while hitting the c key. Or, you can close the Terminal window.${reset}"
echo "${info}----------------------------------------------------------------------${reset}"
echo ""

# Run the client. This script will launch the browser once the server has successfully started.
./utils/runclient.sh &

# Start the server.
npm start
