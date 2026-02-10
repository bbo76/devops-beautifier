/**
 * DevOps Beautifier - Background Service Worker
 * Handles badge notifications for new color detections
 */

(function() {
  'use strict';

  // Track new colors detected
  let newColorsDetected = new Set();

  /**
   * Listen for messages from content scripts
   */
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'NEW_COLOR_DETECTED') {
      handleNewColorDetected(message.payload.color);
      sendResponse({ success: true });
    }
    return true;
  });

  /**
   * Handle new color detection
   */
  async function handleNewColorDetected(color) {
    try {
      // Check if we already have this color in storage
      const result = await chrome.storage.local.get(['colorMappings']);
      const colorMappings = result.colorMappings || {};

      if (colorMappings[color]) {
        // Already mapped, no need to notify
        return;
      }

      // Add to new colors set
      newColorsDetected.add(color);

      // Update badge
      updateBadge();

      console.log('[DevOps Beautifier] New color detected:', color);

    } catch (error) {
      console.error('[DevOps Beautifier] Failed to handle new color:', error);
    }
  }

  /**
   * Update extension badge
   */
  function updateBadge() {
    const count = newColorsDetected.size;

    if (count > 0) {
      chrome.action.setBadgeText({ text: count.toString() });
      chrome.action.setBadgeBackgroundColor({ color: '#FF6B6B' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  }

  /**
   * Clear badge when settings are opened
   */
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name === 'options-page') {
      newColorsDetected.clear();
      updateBadge();
    }
  });

  /**
   * Listen for storage changes to clear badge when colors are saved
   */
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes.colorMappings) {
      // User saved new mappings, clear badge
      newColorsDetected.clear();
      updateBadge();
    }
  });

  console.log('[DevOps Beautifier] Background service worker initialized');
})();
