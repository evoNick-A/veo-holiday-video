import { GoogleGenAI, Modality, Part } from "@google/genai";

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]);
        };
        reader.onerror = (error) => reject(error);
    });
};

export const generateSceneImage = async (prompt: string, referenceImageFile?: File): Promise<string> => {
    if (!process.env.API_KEY) {
        throw new Error("API key not found. Please select an API key.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const parts: Part[] = [{ text: prompt }];

    if (referenceImageFile) {
        const referenceImageBase64 = await fileToBase64(referenceImageFile);
        parts.unshift({
            inlineData: {
                data: referenceImageBase64,
                mimeType: referenceImageFile.type,
            },
        });
    }
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: parts },
        config: {
            responseModalities: [Modality.IMAGE],
        },
    });
    
    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            return part.inlineData.data;
        }
    }

    throw new Error("Image generation with nano banana failed.");
};

export const generateVideo = async (
    prompt: string,
    startImageBase64: string,
    endImageBase64: string,
    onProgress: (message: string) => void
): Promise<string> => {
    // FIX: A new GoogleGenAI instance should be created before each API call to ensure it uses the most up-to-date API key.
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const veoLoadingMessages = [
        "Warming up the video engine...",
        "Casting a cinematic spell...",
        "Stitching pixels into motion...",
        "This can take a few minutes...",
        "Rendering the final frames...",
        "Almost ready to roll!",
    ];
    let messageIndex = 0;
    onProgress(veoLoadingMessages[messageIndex]);

    let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: `An 8-second video that smoothly transforms the starting image into the ending image, creating a magical transition with a ${prompt} theme.`,
        image: {
            imageBytes: startImageBase64,
            mimeType: 'image/png',
        },
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            lastFrame: {
                imageBytes: endImageBase64,
                mimeType: 'image/png',
            },
            aspectRatio: '16:9'
        }
    });

    const progressInterval = setInterval(() => {
        messageIndex = (messageIndex + 1) % veoLoadingMessages.length;
        onProgress(veoLoadingMessages[messageIndex]);
    }, 8000);

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        try {
            operation = await ai.operations.getVideosOperation({ operation: operation });
        } catch (error) {
             clearInterval(progressInterval);
             throw error;
        }
    }
    
    clearInterval(progressInterval);
    
    if (operation.error) {
        throw new Error(`Video generation failed: ${operation.error.message}`);
    }

    let downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;

    // The operation can be 'done' but the result URI might not be populated in the final poll.
    // We'll add a few retry attempts with a short delay to ensure we get the final result.
    if (operation.done && !downloadLink) {
        let retries = 3;
        while (retries > 0 && !downloadLink) {
            await new Promise(resolve => setTimeout(resolve, 3000)); // Wait 3 seconds before retrying
            try {
                operation = await ai.operations.getVideosOperation({ operation: operation });
                if (operation.error) {
                    throw new Error(`Video generation failed during retry: ${operation.error.message}`);
                }
                downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
            } catch (error) {
                console.error("Retry poll failed", error);
            }
            retries--;
        }
    }

    if (!downloadLink) {
        throw new Error("Video generation succeeded, but no download link was found after multiple retries.");
    }

    const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    if (!videoResponse.ok) {
        throw new Error(`Failed to download video: ${videoResponse.statusText}`);
    }

    const videoBlob = await videoResponse.blob();
    return URL.createObjectURL(videoBlob);
};