import React from 'react';
import { Asset, AssetState } from '../types';
import { SpinnerIcon, DownloadIcon, ImageIcon, VideoIcon, ShareIcon } from './icons';

interface AssetDisplayProps {
  title: string;
  asset: Asset;
  loadingMessage?: string;
  type: 'image' | 'video';
}

const AssetDisplay: React.FC<AssetDisplayProps> = ({ title, asset, loadingMessage, type }) => {

  const handleDownload = () => {
    if (!asset.url) return;
    const link = document.createElement('a');
    link.href = asset.url;
    link.download = `${title.toLowerCase().replace(/\s/g, '_')}.${type === 'image' ? 'png' : 'mp4'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleShare = async () => {
    if (!asset.url) return;

    try {
      const response = await fetch(asset.url);
      const blob = await response.blob();
      const fileName = `${title.toLowerCase().replace(/\s/g, '_')}.${type === 'image' ? 'png' : 'mp4'}`;
      const mimeType = type === 'image' ? 'image/png' : 'video/mp4';
      const file = new File([blob], fileName, { type: mimeType });

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: title,
          text: `Check out this ${type} I generated with the Veo Scene Creator!`,
        });
      } else {
        alert('Web Share API is not supported in your browser.');
      }
    } catch (error) {
      console.error('Error sharing:', error);
      alert('An error occurred while trying to share the file.');
    }
  };


  const renderContent = () => {
    switch (asset.state) {
      case AssetState.LOADING:
        return (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <SpinnerIcon />
            <p className="mt-4 text-gray-300">{loadingMessage || 'Loading...'}</p>
          </div>
        );
      case AssetState.LOADED:
        if (!asset.url) return renderError('Asset URL is missing.');
        return (
          <>
            {type === 'image' ? (
              <img src={asset.url} alt={title} className="object-contain w-full h-full" />
            ) : (
              <video src={asset.url} controls loop className="object-contain w-full h-full" />
            )}
            <div className="absolute top-2 right-2 flex flex-col gap-2">
              <button
                onClick={handleDownload}
                className="p-2 bg-black bg-opacity-50 rounded-full text-white hover:bg-opacity-75 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400"
                aria-label={`Download ${title}`}
              >
                <DownloadIcon />
              </button>
              {navigator.share && (
                <button
                  onClick={handleShare}
                  className="p-2 bg-black bg-opacity-50 rounded-full text-white hover:bg-opacity-75 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400"
                  aria-label={`Share ${title}`}
                >
                  <ShareIcon />
                </button>
              )}
            </div>
          </>
        );
      case AssetState.ERROR:
        return renderError(asset.error);
      case AssetState.EMPTY:
      default:
        return (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            {type === 'image' ? <ImageIcon /> : <VideoIcon />}
            <p className="mt-2 text-sm">{title}</p>
          </div>
        );
    }
  };

  const renderError = (errorMessage: string | null) => (
    <div className="flex flex-col items-center justify-center h-full text-center p-4">
      <p className="text-red-400">Error</p>
      <p className="text-xs text-gray-400 mt-2">{errorMessage || 'An unknown error occurred.'}</p>
    </div>
  );

  return (
    <div className="relative aspect-video w-full bg-gray-800 border-2 border-dashed border-gray-600 rounded-lg overflow-hidden flex items-center justify-center">
        {renderContent()}
    </div>
  );
};

export default AssetDisplay;