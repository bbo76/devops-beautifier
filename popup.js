/**
 * DevOps Beautifier - Popup Logic
 * Read-only view, quick toggle, open settings
 */

(function() {
  'use strict';

  // DOM Elements
  const pastelizeToggle = document.getElementById('pastelizeToggle');
  const colorCount = document.getElementById('colorCount');
  const colorPreviewGrid = document.getElementById('colorPreviewGrid');
  const scanColorsButton = document.getElementById('scanColorsButton');
  const openOptionsButton = document.getElementById('openOptionsButton');
  const statusMessage = document.getElementById('statusMessage');
  const paletteOptions = document.querySelectorAll('.palette-option');

  /**
   * Initialize popup
   */
  async function init() {
    try {
      // Load settings from storage
      const result = await chrome.storage.local.get(['detectedColors', 'colorMappings', 'isPastelizeEnabled', 'selectedPalette']);
      const detectedColors = result.detectedColors || [];
      const colorMappings = result.colorMappings || {};
      const isPastelizeEnabled = result.isPastelizeEnabled !== false;
      const selectedPalette = result.selectedPalette || 'soft-pastel';

      // Set toggle state
      pastelizeToggle.checked = isPastelizeEnabled;

      // Set active palette
      paletteOptions.forEach(option => {
        if (option.dataset.palette === selectedPalette) {
          option.classList.add('active');
        } else {
          option.classList.remove('active');
        }
      });

      // Display color count and preview
      colorCount.textContent = detectedColors.length;

      if (detectedColors.length > 0) {
        displayColorPreviews(colorMappings);
      } else {
        colorPreviewGrid.innerHTML = '<p class="empty-message">No colors detected yet. Open Settings to scan colors.</p>';
      }

      // Setup event listeners
      pastelizeToggle.addEventListener('change', handleToggleChange);
      scanColorsButton.addEventListener('click', handleScanColors);
      openOptionsButton.addEventListener('click', openOptionsPage);
      
      // Setup palette selection
      paletteOptions.forEach(option => {
        option.addEventListener('click', () => handlePaletteChange(option.dataset.palette));
      });

    } catch (error) {
      console.error('[DevOps Beautifier] Popup init failed:', error);
    }
  }

  /**
   * Display color preview grid
   */
  function displayColorPreviews(colorMappings) {
    colorPreviewGrid.innerHTML = '';

    Object.entries(colorMappings).forEach(([original, pastel]) => {
      const preview = document.createElement('div');
      preview.className = 'color-preview-item';
      preview.style.backgroundColor = pastel;
      preview.title = `${original} → ${pastel}`;
      
      colorPreviewGrid.appendChild(preview);
    });
  }

  /**
   * Handle toggle change
   */
  async function handleToggleChange() {
    const isPastelizeEnabled = pastelizeToggle.checked;

    try {
      await chrome.storage.local.set({ isPastelizeEnabled });
      console.log('[DevOps Beautifier] Pastelize toggled:', isPastelizeEnabled);
    } catch (error) {
      console.error('[DevOps Beautifier] Failed to save toggle state:', error);
    }
  }

  /**
   * Handle palette change
   */
  async function handlePaletteChange(paletteId) {
    try {
      console.log('[DevOps Beautifier] Changing palette to:', paletteId);
      
      // Update UI
      paletteOptions.forEach(option => {
        if (option.dataset.palette === paletteId) {
          option.classList.add('active');
        } else {
          option.classList.remove('active');
        }
      });
      
      // Load detected colors (original colors, never modified)
      const result = await chrome.storage.local.get(['detectedColors', 'isPastelizeEnabled']);
      const detectedColors = result.detectedColors || [];
      const isPastelizeEnabled = result.isPastelizeEnabled !== false;
      
      console.log('[DevOps Beautifier] Detected colors:', detectedColors.length);
      
      if (isPastelizeEnabled && detectedColors.length > 0) {
        // Regenerate color mappings from ORIGINAL colors with new palette
        const colorMappings = {};
        detectedColors.forEach(originalColor => {
          const pastelColor = pastelizeColor(originalColor, paletteId);
          if (pastelColor) {
            colorMappings[originalColor] = pastelColor;
            console.log('[DevOps Beautifier] Remapped:', originalColor, '→', pastelColor);
          }
        });
        
        // Save updated mappings AND selected palette
        console.log('[DevOps Beautifier] Saving new mappings to storage...');
        await chrome.storage.local.set({ 
          colorMappings,
          selectedPalette: paletteId 
        });
        console.log('[DevOps Beautifier] Mappings saved!');
        
        // Update UI
        displayColorPreviews(colorMappings);
        
        showStatus('Palette applied!', 'success');
      } else {
        // Just save palette selection
        await chrome.storage.local.set({ selectedPalette: paletteId });
      }
      
      console.log('[DevOps Beautifier] Palette change complete');
    } catch (error) {
      console.error('[DevOps Beautifier] Failed to change palette:', error);
      showStatus('Failed to change palette', 'error');
    }
  }

  /**
   * Scan colors from active Azure DevOps tab
   */
  async function handleScanColors() {
    try {
      scanColorsButton.disabled = true;
      showStatus('Scanning...', 'info');

      // Query active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab) {
        showStatus('No active tab found', 'error');
        scanColorsButton.disabled = false;
        return;
      }

      if (!tab.url || !tab.url.includes('dev.azure.com')) {
        showStatus('Please navigate to Azure DevOps', 'error');
        scanColorsButton.disabled = false;
        return;
      }

      // Send message to content script to scan colors
      const response = await chrome.tabs.sendMessage(tab.id, { 
        type: 'SCAN_COLORS_REQUEST' 
      });

      if (response && response.success && response.colors) {
        const scannedColors = response.colors;
        
        if (scannedColors.length === 0) {
          showStatus('No colors found', 'error');
        } else {
          // Load current settings
          const result = await chrome.storage.local.get(['detectedColors', 'isPastelizeEnabled', 'selectedPalette']);
          const detectedColors = new Set(result.detectedColors || []);
          const isPastelizeEnabled = result.isPastelizeEnabled !== false;
          const selectedPalette = result.selectedPalette || 'soft-pastel';
          
          // Add new colors to detected set (only store originals, no duplicates)
          scannedColors.forEach(color => detectedColors.add(color));
          
          // Generate color mappings from detected colors
          const colorMappings = {};
          detectedColors.forEach(color => {
            if (isPastelizeEnabled) {
              const pastelColor = pastelizeColor(color, selectedPalette);
              colorMappings[color] = pastelColor || color;
            } else {
              colorMappings[color] = color;
            }
          });

          // Save both detected colors and mappings
          await chrome.storage.local.set({ 
            detectedColors: Array.from(detectedColors),
            colorMappings 
          });

          // Update UI
          colorCount.textContent = detectedColors.size;
          displayColorPreviews(colorMappings);
          
          showStatus(`Found ${scannedColors.length} colors!`, 'success');
        }
      } else {
        showStatus('Scan failed. Reload page?', 'error');
      }
    } catch (error) {
      console.error('[DevOps Beautifier] Scan failed:', error);
      showStatus('Error: ' + error.message, 'error');
    } finally {
      scanColorsButton.disabled = false;
    }
  }

  /**
   * Show status message
   */
  function showStatus(message, type = 'info') {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    statusMessage.style.display = 'block';
    
    setTimeout(() => {
      statusMessage.style.display = 'none';
    }, 3000);
  }

  /**
   * Open options page
   */
  function openOptionsPage() {
    chrome.runtime.openOptionsPage();
  }

  // Initialize on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
