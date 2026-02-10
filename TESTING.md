# Testing Guide - DevOps Beautifier

## Quick Test Instructions

### 1. Load the Extension

```bash
# Open Chrome
chrome://extensions/
```

1. Enable **"Developer mode"** (toggle in top right)
2. Click **"Load unpacked"**
3. Select this folder: `devops-beautifier/`
4. Extension should appear with the icon

### 2. Test the Options Page

1. Click the extension icon in toolbar
2. Click **"Open Settings"** (or click ⚙️ icon directly)
3. You should see:
   - ✅ "Pastelize" toggle (should be ON by default)
   - ✅ "Scan Colors" button
   - ✅ "Advanced Settings" collapsible section
   - ✅ "Save Changes" button

### 3. Test Color Scanning (requires Azure DevOps)

#### If you have access to Azure DevOps:

1. Navigate to your Sprint Taskboard:
   ```
   https://dev.azure.com/{your-org}/{your-project}/_sprints/taskboard/{sprint-name}
   ```

2. Go back to extension Settings page

3. Click **"Scan Colors"**

4. You should see:
   - ✅ Status message: "Detected X colors"
   - ✅ Color count updated
   - ✅ Color previews displayed
   - ✅ Colors automatically pastellized (if toggle is ON)

5. Click **"Save Changes"**

6. **Refresh your taskboard** → Colors should be transformed! 🎨

#### If you DON'T have Azure DevOps access:

You can still test the UI and logic:

1. Open DevTools Console on the Options page
2. Manually test functions:
   ```javascript
   // Test pastelize algorithm
   pastelizeColor('#FF0000')  // Should return a pastel red like "#FFB3BA"
   pastelizeColor('#00FF00')  // Should return a pastel green like "#BAFFC9"
   ```

### 4. Test the Popup

1. Click the extension icon
2. You should see:
   - ✅ "Pastelize" toggle
   - ✅ Color count (0 initially, or X after scanning)
   - ✅ Color preview grid
   - ✅ "Open Settings" button

3. Toggle "Pastelize" ON/OFF
   - Should save automatically
   - Should sync with Options page

### 5. Test Advanced Settings

1. In Options page, click **"Advanced Settings"**
2. Section should expand
3. You should see:
   - ✅ List of detected colors
   - ✅ Original color → Pastel color mapping
   - ✅ Color pickers for manual adjustment
   - ✅ Hex input fields

4. Try changing a color:
   - Click a color picker
   - Choose a new color
   - Hex input should update
   - Preview should update
   - Click "Save Changes"

### 6. Test on Azure DevOps (Full Integration Test)

**Prerequisites:**
- Access to Azure DevOps Sprint Taskboard
- Taskboard with colored cards

**Test Flow:**

1. Navigate to taskboard
2. Note the original colors (should be bright/ugly)
3. Open extension Settings
4. Click "Scan Colors" → Should detect colors
5. Verify "Pastelize" toggle is ON
6. Click "Save Changes"
7. **Refresh the taskboard page**
8. **Colors should now be pastel!** ✨

**Dynamic Color Test:**

1. With extension active on taskboard
2. Drag a card to a different column (or create new card)
3. New card should automatically get pastel colors (MutationObserver)
4. No refresh needed!

### 7. Test Badge Notifications

1. If a new color appears that wasn't in your mapping:
   - Badge should appear on extension icon (red number)
   - Open Settings → Badge should clear
   - New color should be listed

### 8. Test Reset

1. In Options page, click **"Reset All"**
2. Confirm the dialog
3. All settings should clear:
   - ✅ Color mappings cleared
   - ✅ Color count = 0
   - ✅ Toggle reset to ON
   - ✅ Lists empty

## Expected Behavior Checklist

### Performance
- [ ] Options page loads in < 200ms
- [ ] Color application feels instant (< 100ms)
- [ ] No lag when scrolling taskboard
- [ ] MutationObserver doesn't freeze UI

### Persistence
- [ ] Settings persist after browser restart
- [ ] Toggle state saves automatically
- [ ] Color mappings survive page refresh
- [ ] Works offline (after initial load)

### Error Handling
- [ ] No console errors in normal operation
- [ ] Graceful failure if Azure DevOps DOM changes
- [ ] "Scan Colors" shows helpful error if not on taskboard
- [ ] Invalid hex input is rejected silently

### UX
- [ ] Toggle provides instant visual feedback
- [ ] Status messages appear and disappear appropriately
- [ ] Advanced section expands/collapses smoothly
- [ ] Color pickers are intuitive and responsive

## Debugging Tips

### Check Console Logs

**Background Service Worker:**
```
chrome://extensions/ → DevOps Beautifier → Inspect service worker
```

**Content Script (on Azure DevOps):**
```
F12 on taskboard page → Console tab
Look for: "[DevOps Beautifier]" messages
```

**Options Page:**
```
Right-click on options page → Inspect → Console
```

**Popup:**
```
Right-click on popup → Inspect → Console
```

### Common Issues

**"Scan Colors" doesn't find any colors:**
- Make sure you're on `/sprints/taskboard/` URL
- Check that cards have background colors
- Open DevTools Console for error messages

**Colors not applying on taskboard:**
- Check toggle is ON
- Verify colors were saved (check popup count)
- Refresh the page
- Check console for errors

**Extension not loading:**
- Manifest V3 requires Chrome 88+
- Check for syntax errors in manifest.json
- Look for errors in chrome://extensions/

## Success Criteria

If all these work, you're good to go! ✅

1. ✅ Extension loads without errors
2. ✅ Options page renders correctly
3. ✅ Scan detects colors from Azure DevOps
4. ✅ Pastelize algorithm generates nice pastel colors
5. ✅ Toggle ON applies colors to taskboard
6. ✅ Toggle OFF restores original colors
7. ✅ Settings persist across sessions
8. ✅ Popup displays current state correctly
9. ✅ Advanced manual adjustments work
10. ✅ Performance is imperceptible (< 50ms overhead)

---

**Ready to beautify your taskboard!** 🎨✨
