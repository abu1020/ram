
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { AppStatus, GroundingSource } from './types';
import * as geminiService from './services/geminiService';
import { playAudio } from './utils/audio';
import Loader from './components/Loader';
import { CameraIcon, SparklesIcon, SpeakerIcon, RefreshIcon } from './components/icons';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [landmarkName, setLandmarkName] = useState<string>('');
  const [historyText, setHistoryText] = useState<string>('');
  const [sources, setSources] = useState<GroundingSource[]>([]);
  const [narration, setNarration] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Clean up the object URL when the component unmounts or the image changes
    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [imageUrl]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      setImageFile(file);
      setImageUrl(URL.createObjectURL(file));
      setError(null);
      setLandmarkName('');
      setHistoryText('');
      setSources([]);
      setNarration(null);
      setStatus(AppStatus.IDLE);
    }
  };

  const handleAnalyze = useCallback(async () => {
    if (!imageFile) return;

    try {
      setStatus(AppStatus.ANALYZING);
      setError(null);
      const name = await geminiService.identifyLandmark(imageFile);
      setLandmarkName(name);

      setStatus(AppStatus.FETCHING_INFO);
      const { text, sources } = await geminiService.fetchLandmarkInfo(name);
      setHistoryText(text);
      setSources(sources);
      
      setStatus(AppStatus.GENERATING_AUDIO);
      const audio = await geminiService.generateNarration(text);
      setNarration(audio);
      
      setStatus(AppStatus.READY);

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred.');
      setStatus(AppStatus.ERROR);
    }
  }, [imageFile]);

  const handleReset = () => {
    setImageFile(null);
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
    setLandmarkName('');
    setHistoryText('');
    setSources([]);
    setNarration(null);
    setError(null);
    setStatus(AppStatus.IDLE);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const statusMessages: Record<AppStatus, string> = {
    [AppStatus.IDLE]: '',
    [AppStatus.ANALYZING]: 'Identifying landmark...',
    [AppStatus.FETCHING_INFO]: 'Fetching historical info...',
    [AppStatus.GENERATING_AUDIO]: 'Creating audio narration...',
    [AppStatus.READY]: '',
    [AppStatus.ERROR]: '',
  };

  const renderContent = () => {
    if (status === AppStatus.ANALYZING || status === AppStatus.FETCHING_INFO || status === AppStatus.GENERATING_AUDIO) {
      return <Loader message={statusMessages[status]} />;
    }

    if (status === AppStatus.READY || status === AppStatus.ERROR) {
      return (
        <div className="w-full max-w-4xl mx-auto bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-lg overflow-hidden md:flex">
          <div className="md:w-1/2">
            <img src={imageUrl!} alt="Landmark" className="object-cover h-64 w-full md:h-full" />
          </div>
          <div className="p-6 md:p-8 space-y-4 md:w-1/2 flex flex-col">
            <h2 className="text-3xl font-bold text-cyan-300">{landmarkName}</h2>
            {error ? (
                 <div className="bg-red-900/50 border border-red-700 text-red-200 px-4 py-3 rounded-lg flex-grow flex items-center justify-center">
                    <p>{error}</p>
                 </div>
            ) : (
                <div className="text-gray-300 leading-relaxed overflow-y-auto max-h-64 pr-2 flex-grow">
                    <p>{historyText}</p>
                </div>
            )}
            {sources.length > 0 && (
              <div className="text-sm">
                <h4 className="font-semibold text-gray-400 mb-1">Sources:</h4>
                <ul className="list-disc list-inside space-y-1">
                  {sources.map((source, index) => source.web && (
                    <li key={index}>
                      <a href={source.web.uri} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline truncate">
                        {source.web.title || source.web.uri}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex-shrink-0 pt-4 flex gap-4">
              {narration && !error && (
                <button 
                  onClick={() => playAudio(narration)} 
                  className="flex-1 inline-flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-cyan-600 hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 focus:ring-offset-gray-900 transition-colors"
                >
                  <SpeakerIcon className="w-5 h-5 mr-2" />
                  Play Narration
                </button>
              )}
               <button 
                onClick={handleReset} 
                className="flex-1 inline-flex items-center justify-center px-4 py-3 border border-gray-600 text-base font-medium rounded-md shadow-sm text-gray-300 bg-gray-700 hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 focus:ring-offset-gray-900 transition-colors"
              >
                <RefreshIcon className="w-5 h-5 mr-2" />
                Start Over
              </button>
            </div>
          </div>
        </div>
      );
    }
    
    return null; // Don't render anything if not analyzing or ready
  };


  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4 selection:bg-cyan-500/30">
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center text-center space-y-8">
            <header className="space-y-2">
                <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-fuchsia-500">
                    Photo Landmark Narrator
                </h1>
                <p className="text-lg md:text-xl text-gray-400 max-w-2xl">
                    Snap a landmark. Hear its story. Your personal AI tour guide.
                </p>
            </header>

            {!imageUrl && (
              <div className="w-full max-w-lg">
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                />
                <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center px-6 py-4 border border-transparent text-lg font-medium rounded-xl shadow-lg text-white bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 focus:ring-offset-gray-900 transform hover:scale-105 transition-transform"
                >
                    <CameraIcon className="w-6 h-6 mr-3" />
                    Upload or Take a Photo
                </button>
              </div>
            )}

            {imageUrl && status === AppStatus.IDLE && (
                <div className="space-y-6 w-full max-w-lg flex flex-col items-center">
                    <img src={imageUrl} alt="Preview" className="rounded-xl shadow-lg max-h-80 object-contain" />
                    <button
                        onClick={handleAnalyze}
                        className="w-full inline-flex items-center justify-center px-6 py-4 border border-transparent text-lg font-medium rounded-xl shadow-lg text-gray-900 bg-gradient-to-r from-fuchsia-400 to-yellow-300 hover:from-fuchsia-500 hover:to-yellow-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-fuchsia-500 focus:ring-offset-gray-900 transform hover:scale-105 transition-transform"
                    >
                        <SparklesIcon className="w-6 h-6 mr-3" />
                        Tell Me About This Place
                    </button>
                </div>
            )}
            
            {renderContent()}
        </div>
    </div>
  );
};

export default App;
