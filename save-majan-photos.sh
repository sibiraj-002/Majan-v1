#!/bin/sh
# Copies the Majan photos, client logos and film that the homepage loads from majan.com
# into assets/images/majan/ and points the pages at the local copies.
# Run once from this folder:  sh save-majan-photos.sh
set -e
cd "$(dirname "$0")"
mkdir -p assets/images/majan
for page in index about; do cp "$page.html" "$page.backup.html"; done
grep -o 'https://majan.com/wp-content/uploads/[^"]*' index.html about.html | cut -d: -f2- | sort -u | while read -r url; do
  file="assets/images/majan/$(basename "$url")"
  echo "Saving $(basename "$url")"
  curl -fsSL "$url" -o "$file"
  sed -i.tmp "s|$url|$file|g" index.html about.html
done
rm -f index.html.tmp about.html.tmp
echo "Done. The previous versions are index.backup.html and about.backup.html."
