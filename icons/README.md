# Icons Placeholder

## TODO: Generate proper icons

The extension needs PNG icons in these sizes:
- icon16.png (16x16) - Toolbar icon
- icon48.png (48x48) - Extension management
- icon128.png (128x128) - Chrome Web Store listing

### Option 1: Use Python script (requires Pillow)

```bash
pip3 install Pillow
python3 generate_icons.py
```

### Option 2: Use online tool

1. Go to https://www.favicon-generator.org/
2. Upload the `icon.svg` file
3. Download 16x16, 48x48, and 128x128 PNG files
4. Save them as icon16.png, icon48.png, icon128.png in this folder

### Option 3: Use any image editor

Create simple 128x128 icon with:
- Pastel green background (#A8E6CF)
- Three colored circles (pink, yellow, green pastels)
- Simple design representing color transformation

Then resize to 48x48 and 16x16.

### Temporary Workaround

The extension will work without icons (Chrome will use a default icon).
You can test all functionality before creating proper icons.
