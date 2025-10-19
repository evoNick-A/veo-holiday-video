import React, { useState, useEffect, useCallback } from 'react';
import { Asset, AssetState, Theme } from './types';
import { generateSceneImage, generateVideo } from './services/geminiService';
import AssetDisplay from './components/AssetDisplay';
import ImageUploader from './components/ImageUploader';
import ThemeSelector from './components/ThemeSelector';

const initialAsset: Asset = { state: AssetState.EMPTY, url: null, error: null, file: null };

function App() {
  const [originalImage, setOriginalImage] = useState<Asset>(initialAsset);
  const [startImage, setStartImage] = useState<Asset>(initialAsset);
  const [endImage, setEndImage] = useState<Asset>(initialAsset);
  const [video, setVideo] = useState<Asset>(initialAsset);
  const [theme, setTheme] = useState<Theme>(Theme.Halloween);
  const [customPrompt, setCustomPrompt] = useState('');
  const [videoLoadingMessage, setVideoLoadingMessage] = useState('');
  const [apiKeySelected, setApiKeySelected] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const checkApiKey = useCallback(async () => {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    setApiKeySelected(hasKey);
  }, []);

  useEffect(() => {
    checkApiKey();
  }, [checkApiKey]);

  const handleImageSelect = (file: File) => {
    const url = URL.createObjectURL(file);
    setOriginalImage({ state: AssetState.LOADED, url, file, error: null });
  };

  const resetGeneration = () => {
    setIsGenerating(false);
    setStartImage(initialAsset);
    setEndImage(initialAsset);
    setVideo(initialAsset);
    setVideoLoadingMessage('');
  };

  const handleGenerate = async () => {
    if (!originalImage.file) {
        alert("Please upload a starting image first.");
        return;
    }

    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
        setApiKeySelected(false);
        await window.aistudio.openSelectKey();
        // Assume success after prompt, re-check on next attempt if it fails
        setApiKeySelected(true); 
    }
    
    resetGeneration();
    setIsGenerating(true);

    const prompt = theme === Theme.Custom ? customPrompt : theme;
    if (!prompt) {
      alert("Please select a theme or enter a custom prompt.");
      setIsGenerating(false);
      return;
    }

    let startImageBase64: string | null = null;
    let endImageBase64: string | null = null;

    try {
      // Generate Start Image
      setStartImage({ state: AssetState.LOADING, url: null, error: null });
      const startPrompt = `Create a cinematic, photorealistic, high-resolution starting scene with a ${prompt} theme, inspired by the provided image. Crucially, maintain the appearance and characteristics of the person from the original photo, seamlessly integrating them into this new themed environment. The new image must have a 16:9 aspect ratio.`;
      startImageBase64 = await generateSceneImage(startPrompt, originalImage.file);
      const startImageUrl = `data:image/png;base64,${startImageBase64}`;
      
      const startImageResponse = await fetch(startImageUrl);
      const startImageBlob = await startImageResponse.blob();
      const startImageFile = new File([startImageBlob], "start_scene.png", { type: "image/png" });

      setStartImage({ state: AssetState.LOADED, url: startImageUrl, error: null, file: startImageFile });

      // Generate End Image using the Start Image as a reference
      setEndImage({ state: AssetState.LOADING, url: null, error: null });
      const endPrompt = `Create a cinematic, photorealistic, high-resolution final scene with a ${prompt} theme. This scene should be an evolution or a conclusion to the story from the provided starting scene image. Maintain the appearance and characteristics of the character and seamlessly continue their journey in this themed environment. The new image must have a 16:9 aspect ratio.`;
      endImageBase64 = await generateSceneImage(endPrompt, startImageFile);
      const endImageUrl = `data:image/png;base64,${endImageBase64}`;
      setEndImage({ state: AssetState.LOADED, url: endImageUrl, error: null });

      // Generate Video
      setVideo({ state: AssetState.LOADING, url: null, error: null });
      const videoUrl = await generateVideo(prompt, startImageBase64, endImageBase64, setVideoLoadingMessage);
      setVideo({ state: AssetState.LOADED, url: videoUrl, error: null });

    } catch (error: any) {
      const errorMessage = error.message || 'An unknown error occurred.';
      console.error(error);
      if (startImage.state === AssetState.LOADING) {
        setStartImage({ state: AssetState.ERROR, url: null, error: errorMessage });
      } else if (endImage.state === AssetState.LOADING) {
        setEndImage({ state: AssetState.ERROR, url: null, error: errorMessage });
      } else {
        setVideo({ state: AssetState.ERROR, url: null, error: errorMessage });
      }
       if (errorMessage.includes("Requested entity was not found")) {
         setApiKeySelected(false);
       }
    } finally {
      setIsGenerating(false);
    }
  };

  const isGenerateDisabled = isGenerating || originalImage.state !== AssetState.LOADED || (theme === Theme.Custom && !customPrompt);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
            Veo Scene Creator
          </h1>
          <p className="mt-2 text-gray-400">Transform your images into stunning themed videos.</p>
        </header>

        {!apiKeySelected && (
            <div className="bg-yellow-900/50 border border-yellow-700 text-yellow-200 px-4 py-3 rounded-lg relative mb-6 text-center">
                <p>To generate videos with Veo, you need to select an API key and enable billing.</p>
                <div className="mt-3 flex flex-col sm:flex-row justify-center items-center gap-4">
                  <button onClick={window.aistudio.openSelectKey} className="bg-yellow-600 hover:bg-yellow-500 text-white font-bold py-2 px-4 rounded-md transition-colors">
                      Select API Key
                  </button>
                  <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-yellow-300 hover:text-yellow-100 underline">
                      Learn more about billing
                  </a>
                </div>
            </div>
        )}

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Controls Column */}
          <div className="lg:col-span-1 bg-gray-800/50 p-6 rounded-lg space-y-6 flex flex-col">
            <h2 className="text-2xl font-semibold border-b border-gray-700 pb-2">1. Start Image</h2>
            <ImageUploader onImageSelect={handleImageSelect} imageAsset={originalImage} />
            <h2 className="text-2xl font-semibold border-b border-gray-700 pb-2 pt-4">2. Select Theme</h2>
            <ThemeSelector
              selectedTheme={theme}
              onThemeChange={setTheme}
              customPrompt={customPrompt}
              onCustomPromptChange={setCustomPrompt}
              isDisabled={isGenerating}
            />
            <div className="flex-grow"></div>
            <button
              onClick={handleGenerate}
              disabled={isGenerateDisabled}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
            >
              {isGenerating ? 'Creating Magic...' : 'Generate Video'}
            </button>
          </div>

          {/* Results Column */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-gray-800/50 p-6 rounded-lg">
                <h2 className="text-2xl font-semibold mb-4 text-center">Generated Video</h2>
                <AssetDisplay title="Generated Video" asset={video} type="video" loadingMessage={videoLoadingMessage}/>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-gray-800/50 p-6 rounded-lg">
                    <h2 className="text-2xl font-semibold mb-4 text-center">Generated Start Scene</h2>
                    <AssetDisplay title="Generated Start Scene" asset={startImage} type="image" loadingMessage="Generating start scene..."/>
                </div>
                <div className="bg-gray-800/50 p-6 rounded-lg">
                    <h2 className="text-2xl font-semibold mb-4 text-center">Generated End Scene</h2>
                    <AssetDisplay title="Generated End Scene" asset={endImage} type="image" loadingMessage="Generating end scene..."/>
                </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
