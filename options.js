/**
 * DevOps Beautifier - Options Page Logic
 * Handles color scanning, pastelize toggle, manual adjustments, and save
 */

(function() {
  'use strict';

  // DOM Elements
  const pastelizeToggle = document.getElementById('pastelizeToggle');
  const saveButton = document.getElementById('saveButton');
  const resetButton = document.getElementById('resetButton');
  const statusMessage = document.getElementById('statusMessage');
  const colorCount = document.getElementById('colorCount');
  const colorList = document.getElementById('colorList');
  const advancedToggle = document.getElementById('advancedToggle');
  const advancedContent = document.getElementById('advancedContent');
  const advancedColorList = document.getElementById('advancedColorList');

  // State
  let detectedColors = new Set();
  let colorMappings = {};
  let isPastelizeEnabled = true;

  /**
   * Initialize options page
   */
  async function init() {
    try {
      // Load saved settings
      const result = await chrome.storage.local.get(['detectedColors', 'colorMappings', 'isPastelizeEnabled', 'selectedPalette']);
      colorMappings = result.colorMappings || {};
      isPastelizeEnabled = result.isPastelizeEnabled !== false;
      const selectedPalette = result.selectedPalette || 'soft-pastel';
      
      // Load detected colors (original colors)
      if (result.detectedColors && result.detectedColors.length > 0) {
        detectedColors = new Set(result.detectedColors);
      } else if (Object.keys(colorMappings).length > 0) {
        // Fallback: if detectedColors not stored yet, use colorMappings keys
        detectedColors = new Set(Object.keys(colorMappings));
      }

      // Set toggle state
      pastelizeToggle.checked = isPastelizeEnabled;

      // Populate UI with existing mappings
      if (detectedColors.size > 0) {
        updateColorList();
        updateAdvancedColorList();
      }

      // Setup event listeners
      setupEventListeners();

      console.log('[DevOps Beautifier] Options page initialized');
      
      // Auto-scan colors on load
      await handleScanColors();
    } catch (error) {
      console.error('[DevOps Beautifier] Init failed:', error);
      showStatus('Failed to load settings', 'error');
    }
  }

  /**
   * Setup all event listeners
   */
  function setupEventListeners() {
    pastelizeToggle.addEventListener('change', handleToggleChange);
    saveButton.addEventListener('click', handleSave);
    resetButton.addEventListener('click', handleReset);
    advancedToggle.addEventListener('click', toggleAdvancedSection);
  }

  /**
   * Handle pastelize toggle change
   */
  async function handleToggleChange() {
    isPastelizeEnabled = pastelizeToggle.checked;
    console.log('[DevOps Beautifier] Pastelize toggled:', isPastelizeEnabled);

    // Save immediately
    try {
      await chrome.storage.local.set({ isPastelizeEnabled });
      showStatus(isPastelizeEnabled ? 'Pastelize enabled' : 'Pastelize disabled', 'success');
    } catch (error) {
      console.error('[DevOps Beautifier] Failed to save toggle state:', error);
      showStatus('Failed to save toggle state', 'error');
    }
  }

  /**
   * Scan colors from active Azure DevOps tab
   */
  async function handleScanColors() {
    try {
      showStatus('Scanning colors from Azure DevOps...', 'success');

      // Query active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab) {
        showStatus('No active tab found', 'error');
        return;
      }

      if (!tab.url || !tab.url.includes('dev.azure.com')) {
        showStatus('Please navigate to an Azure DevOps Sprint Taskboard page', 'error');
        return;
      }

      // Send message to content script to scan colors
      const response = await chrome.tabs.sendMessage(tab.id, { 
        type: 'SCAN_COLORS_REQUEST' 
      });

      if (response && response.success && response.colors) {
        const scannedColors = response.colors;
        
        if (scannedColors.length === 0) {
          showStatus('No colors detected. Make sure you are on the Sprint Taskboard.', 'error');
        } else {
          // Load selected palette
          const result = await chrome.storage.local.get('selectedPalette');
          const selectedPalette = result.selectedPalette || 'soft-pastel';
          
          // Add scanned colors to detected set (original colors only)
          scannedColors.forEach(color => detectedColors.add(color));
          
          // Regenerate color mappings from detected colors
          colorMappings = {};
          detectedColors.forEach(color => {
            if (isPastelizeEnabled) {
              const pastelColor = pastelizeColor(color, selectedPalette);
              if (pastelColor) {
                colorMappings[color] = pastelColor;
              }
            } else {
              colorMappings[color] = color;
            }
          });

          // Save both detected colors and mappings
          await chrome.storage.local.set({ 
            detectedColors: Array.from(detectedColors),
            colorMappings 
          });

          updateColorList();
          updateAdvancedColorList();
          showStatus(`Detected ${scannedColors.length} colors`, 'success');
        }
      } else {
        showStatus('Failed to scan colors. Content script may not be ready.', 'error');
      }
    } catch (error) {
      console.error('[DevOps Beautifier] Scan failed:', error);
      showStatus('Failed to scan colors. Make sure the page is fully loaded.', 'error');
    }
  }

  /**
   * Update color list display
   */
  function updateColorList() {
    colorCount.textContent = detectedColors.size;

    if (detectedColors.size === 0) {
      colorList.innerHTML = '<p class="empty-state">Click "Scan Colors" to detect colors from Azure DevOps taskboard</p>';
      return;
    }

    colorList.innerHTML = '';
    detectedColors.forEach(color => {
      const pastelColor = colorMappings[color] || color;
      
      const item = document.createElement('div');
      item.className = 'color-item';
      item.innerHTML = `
        <div class="color-preview" style="background-color: ${pastelColor};"></div>
        <div class="color-info">
          <div class="color-name">${pastelColor}</div>
        </div>
      `;
      colorList.appendChild(item);
    });
  }

  /**
   * Update advanced color list with color pickers
   */
  function updateAdvancedColorList() {
    if (detectedColors.size === 0) {
      advancedColorList.innerHTML = '<p class="empty-state">No colors detected yet</p>';
      return;
    }

    advancedColorList.innerHTML = '';
    detectedColors.forEach(originalColor => {
      const pastelColor = colorMappings[originalColor] || originalColor;

      const item = document.createElement('div');
      item.className = 'advanced-color-item';
      item.innerHTML = `
        <div class="color-original">
          <div class="color-label">Original</div>
          <div class="color-picker-wrapper">
            <div class="color-preview" style="background-color: ${originalColor};"></div>
            <span class="color-hex-input" style="border: none; background: transparent;">${originalColor}</span>
          </div>
        </div>
        <span class="arrow-icon">→</span>
        <div class="color-pastel">
          <div class="color-label">Pastel</div>
          <div class="color-picker-wrapper">
            <input type="color" class="color-picker" value="${pastelColor.toLowerCase()}" data-original="${originalColor}">
            <input type="text" class="color-hex-input" value="${pastelColor}" data-original="${originalColor}" maxlength="7" pattern="^#[0-9A-Fa-f]{6}$">
          </div>
        </div>
      `;

      // Add event listeners for color picker and hex input
      const colorPicker = item.querySelector('.color-picker');
      const hexInput = item.querySelector('.color-hex-input[data-original]');

      colorPicker.addEventListener('change', (e) => {
        const newColor = e.target.value.toUpperCase();
        hexInput.value = newColor;
        colorMappings[originalColor] = newColor;
        updateColorList();
      });

      hexInput.addEventListener('input', (e) => {
        const newColor = e.target.value.toUpperCase();
        if (isValidHexColor(newColor)) {
          colorPicker.value = newColor.toLowerCase();
          colorMappings[originalColor] = newColor;
          updateColorList();
        }
      });

      advancedColorList.appendChild(item);
    });
  }

  /**
   * Toggle advanced section
   */
  function toggleAdvancedSection() {
    advancedToggle.classList.toggle('active');
    advancedContent.classList.toggle('open');
  }

  /**
   * Save color mappings to storage
   */
  async function handleSave() {
    try {
      saveButton.disabled = true;
      
      await chrome.storage.local.set({ 
        detectedColors: Array.from(detectedColors),
        colorMappings,
        isPastelizeEnabled
      });

      showStatus('Settings saved successfully!', 'success');
      console.log('[DevOps Beautifier] Saved', detectedColors.size, 'detected colors and', Object.keys(colorMappings).length, 'color mappings');

      // Notify content scripts
      const tabs = await chrome.tabs.query({ url: 'https://dev.azure.com/*/*' });
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          type: 'COLORS_UPDATED',
          payload: { colorMappings }
        }).catch(() => {
          // Ignore errors if content script not ready
        });
      });

    } catch (error) {
      console.error('[DevOps Beautifier] Save failed:', error);
      showStatus('Failed to save settings', 'error');
    } finally {
      saveButton.disabled = false;
    }
  }

  /**
   * Reset all settings
   */
  async function handleReset() {
    if (!confirm('Are you sure you want to reset all settings? This will clear all color mappings.')) {
      return;
    }

    try {
      resetButton.disabled = true;

      // Clear storage
      await chrome.storage.local.clear();
      
      // Reset local state
      detectedColors.clear();
      colorMappings = {};
      isPastelizeEnabled = true;
      pastelizeToggle.checked = true;

      // Update UI
      updateColorList();
      updateAdvancedColorList();
      showStatus('Settings reset successfully', 'success');
      
      // Notify content scripts to restore original colors
      const tabs = await chrome.tabs.query({ url: 'https://dev.azure.com/*/*' });
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          type: 'RESET_COLORS'
        }).catch(() => {
          // Ignore errors if content script not ready
        });
      });

    } catch (error) {
      console.error('[DevOps Beautifier] Reset failed:', error);
      showStatus('Failed to reset settings', 'error');
    } finally {
      resetButton.disabled = false;
    }
  }

  /**
   * Show status message
   */
  function showStatus(message, type = 'success') {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    
    setTimeout(() => {
      statusMessage.className = 'status-message';
    }, 3000);
  }

  // Initialize on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
