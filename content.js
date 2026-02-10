/**
 * DevOps Beautifier - Content Script
 * Runs on Azure DevOps Sprint Taskboard pages
 * Detects and applies color mappings to taskboard cards
 */

(function() {
  'use strict';

  // Constants
  const DEBOUNCE_MS = 200;
  const CARD_SELECTOR = '.taskboard-card.wit-card';
  
  // State
  let colorMappings = {};
  let isPastelizeEnabled = false;
  let debounceTimer;
  let observer;

  /**
   * Initialize content script
   */
  async function init() {
    try {
      // Load settings from storage
      const result = await chrome.storage.local.get(['colorMappings', 'isPastelizeEnabled']);
      colorMappings = result.colorMappings || {};
      isPastelizeEnabled = result.isPastelizeEnabled !== false; // Default to true
      
      console.log('[DevOps Beautifier] Initialized with', Object.keys(colorMappings).length, 'color mappings');
      
      // Apply colors if enabled
      if (isPastelizeEnabled) {
        applyColorMappings();
      }
      
      // Setup observers and listeners
      setupMutationObserver();
      setupStorageListener();
      setupMessageListener();
      
    } catch (error) {
      console.error('[DevOps Beautifier] Init failed:', error);
    }
  }

  /**
   * Apply color mappings to all taskboard cards
   */
  function applyColorMappings() {
    if (!isPastelizeEnabled) {
      console.log('[DevOps Beautifier] Pastelize is disabled, skipping color application');
      return;
    }
    
    const cards = document.querySelectorAll(CARD_SELECTOR);
    let appliedCount = 0;
    
    cards.forEach(card => {
      // Check inline style first
      const inlineStyle = card.style.backgroundColor;
      
      // Skip if using CSS variables (don't override theme colors)
      if (inlineStyle && inlineStyle.includes('var(')) {
        return;
      }
      
      // Store original color on first application (if not already stored)
      if (!card.dataset.originalBgColor) {
        const bgColor = getComputedStyle(card).backgroundColor;
        if (bgColor && bgColor !== 'transparent' && bgColor !== 'rgba(0, 0, 0, 0)') {
          const hexColor = rgbToHex(bgColor);
          if (hexColor && isValidHexColor(hexColor)) {
            card.dataset.originalBgColor = hexColor;
            console.log('[DevOps Beautifier] Stored original color:', hexColor);
          }
        }
      }
      
      // Get the original color from dataset
      const originalColor = card.dataset.originalBgColor;
      
      if (!originalColor) {
        return;
      }
      
      // Apply mapping if exists
      if (colorMappings[originalColor]) {
        card.style.backgroundColor = colorMappings[originalColor];
        appliedCount++;
      } else if (isValidHexColor(originalColor)) {
        // New color detected
        notifyNewColorDetected(originalColor);
      }
    });
    
    if (appliedCount > 0) {
      console.log('[DevOps Beautifier] Applied colors to', appliedCount, 'cards');
    }
  }

  /**
   * Restore original colors (remove inline backgroundColor)
   */
  function restoreOriginalColors() {
    const cards = document.querySelectorAll(CARD_SELECTOR);
    let restoredCount = 0;
    
    cards.forEach(card => {
      // Get the original color from dataset
      const originalColor = card.dataset.originalBgColor;
      
      if (originalColor) {
        // Restore original color
        card.style.backgroundColor = originalColor;
        restoredCount++;
      } else {
        // No original color stored, remove inline style
        card.style.backgroundColor = '';
      }
    });
    
    console.log('[DevOps Beautifier] Restored original colors for', restoredCount, 'cards');
  }

  /**
   * Scan all taskboard cards and return detected colors
   * @returns {Array<string>} Array of unique hex colors found
   */
  function scanAllColors() {
    const cards = document.querySelectorAll('.wit-card');
    const detectedColors = new Set();
    
    console.log('[DevOps Beautifier] Scanning', cards.length, 'cards for colors');
    
    cards.forEach(card => {
      // First check if we already stored the original color
      let hexColor = card.dataset.originalBgColor;
      
      if (!hexColor) {
        // ONLY look at inline style (not computed style)
        // This ensures we skip CSS variables like rgba(var(--palette-neutral-0), 1)
        const inlineStyle = card.style.backgroundColor;
        
        // Skip if no inline style or if it contains CSS variables
        if (!inlineStyle || inlineStyle === '' || inlineStyle === 'transparent') {
          return;
        }
        
        // Skip if the inline style contains CSS variables (var(...))
        if (inlineStyle.includes('var(')) {
          console.log('[DevOps Beautifier] Skipping CSS variable color:', inlineStyle);
          return;
        }
        
        // Only process hardcoded rgb/rgba colors
        if (!inlineStyle.match(/^rgba?\(/)) {
          return;
        }
        
        // Convert to hex
        hexColor = rgbToHex(inlineStyle);
        
        // Store original color in dataset for future reference
        if (hexColor && isValidHexColor(hexColor)) {
          card.dataset.originalBgColor = hexColor;
        }
      }
      
      if (hexColor && isValidHexColor(hexColor)) {
        detectedColors.add(hexColor);
        console.log('[DevOps Beautifier] Found hardcoded color:', hexColor);
      }
    });
    
    const colorsArray = Array.from(detectedColors);
    console.log('[DevOps Beautifier] Total unique colors found:', colorsArray.length);
    
    return colorsArray;
  }

  /**
   * Notify background script of new color detected
   */
  function notifyNewColorDetected(color) {
    // Only notify once per color per session
    if (sessionStorage.getItem(`color_notified_${color}`)) {
      return;
    }
    
    sessionStorage.setItem(`color_notified_${color}`, 'true');
    
    chrome.runtime.sendMessage({
      type: 'NEW_COLOR_DETECTED',
      payload: { color }
    }).catch(error => {
      // Silent failure - background might not be ready
      console.log('[DevOps Beautifier] Failed to notify new color:', error.message);
    });
  }

  // Start initialization
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
