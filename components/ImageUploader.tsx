
import React, { useRef } from 'react';
import { Asset, AssetState } from '../types';
import { ImageIcon, CameraIcon } from './icons';

interface ImageUploaderProps {
  onImageSelect: (file: File) => void;
  imageAsset: Asset;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageSelect, imageAsset }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
    event.target.value = ''; // Reset input
  };
  
  return (
    <div className="w-full">
      <div className="aspect-video w-full bg-gray-800 border-2 border-dashed border-gray-600 rounded-lg overflow-hidden flex items-center justify-center relative">
        {imageAsset.state === AssetState.LOADED && imageAsset.url ? (
           <img src={imageAsset.url} alt="Uploaded preview" className="object-contain w-full h-full" />
        ) : (
          <div className="text-center text-gray-400">
            <ImageIcon className="w-16 h-16 mx-auto text-gray-500"/>
            <p className="mt-2">Your Starting Image</p>
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
        <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleFileChange} className="hidden" />
        <button onClick={() => fileInputRef.current?.click()} className="flex-1 text-center bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-md transition-colors w-full">
          Upload Image
        </button>
        <button onClick={() => cameraInputRef.current?.click()} className="flex-1 flex items-center justify-center bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-md transition-colors w-full">
            <CameraIcon /> Take Photo
        </button>
      </div>
    </div>
  );
};

export default ImageUploader;
