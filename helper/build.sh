#!/bin/sh
# Builds the helper with its Info.plist embedded, signs it ad hoc and installs
# it outside any vault, so that the binary never syncs.
# macOS attributes calendar access to Obsidian, the parent app, so the grant
# does not depend on this binary's signature.
set -eu
cd "$(dirname "$0")"
out="../dist/helper"
target="$HOME/Library/Application Support/obsidian-calget"
mkdir -p "$out" "$target"

xcrun swiftc -O -target arm64-apple-macosx14.0 main.swift -o "$out/calget-helper" \
  -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __info_plist -Xlinker Info.plist
codesign --force --sign - --identifier id.calget.helper "$out/calget-helper"

# Rename into place: overwriting a signed binary makes macOS kill it.
cp "$out/calget-helper" "$target/calget-helper.new"
mv -f "$target/calget-helper.new" "$target/calget-helper"
echo "Installed $target/calget-helper"
