
import React from 'react';
import { Theme } from '../types';

interface ThemeSelectorProps {
  selectedTheme: Theme;
  onThemeChange: (theme: Theme) => void;
  customPrompt: string;
  onCustomPromptChange: (prompt: string) => void;
  isDisabled: boolean;
}

const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  selectedTheme,
  onThemeChange,
  customPrompt,
  onCustomPromptChange,
  isDisabled,
}) => {
  return (
    <div className="w-full space-y-4">
      <div>
        <label htmlFor="theme-select" className="block text-sm font-medium text-gray-300 mb-2">
          Choose a Theme
        </label>
        <select
          id="theme-select"
          value={selectedTheme}
          onChange={(e) => onThemeChange(e.target.value as Theme)}
          disabled={isDisabled}
          className="bg-gray-700 border border-gray-600 text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 disabled:opacity-50"
        >
          {Object.values(Theme).map((theme) => (
            <option key={theme} value={theme}>
              {theme}
            </option>
          ))}
        </select>
      </div>
      {selectedTheme === Theme.Custom && (
        <div>
          <label htmlFor="custom-prompt" className="block text-sm font-medium text-gray-300 mb-2">
            Custom Prompt
          </label>
          <input
            type="text"
            id="custom-prompt"
            value={customPrompt}
            onChange={(e) => onCustomPromptChange(e.target.value)}
            disabled={isDisabled}
            placeholder="e.g., a futuristic cyberpunk city"
            className="bg-gray-700 border border-gray-600 text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 disabled:opacity-50"
          />
        </div>
      )}
    </div>
  );
};

export default ThemeSelector;
