#!/bin/sh
# Builds the helper CLI with its Info.plist embedded, ad-hoc signed.
# macOS attributes calendar access to Obsidian, the parent app, so the grant
# does not depend on this binary's signature.
set -eu
cd "$(dirname "$0")"
out="../dist/helper"
mkdir -p "$out"

xcrun swiftc -O -target arm64-apple-macosx14.0 main.swift -o "$out/calget-helper" \
  -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __info_plist -Xlinker Info.plist
codesign --force --sign - --identifier id.calget.helper "$out/calget-helper"
