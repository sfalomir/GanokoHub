
import React, { useState } from 'react';
import { editImageWithGemini } from '../services/geminiService';
import { Sparkles, Loader2, Wand2, Upload, Send } from 'lucide-react';

interface ImageEditorProps {
  onImageEdited: (newImageUrl: string) => void;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ onImageEdited }) => {
  const [image, setImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEdit = async () => {
    if (!image || !prompt) return;
    setIsEditing(true);
    const result = await editImageWithGemini(image, prompt);
    setIsEditing(false);
    if (result) {
      setImage(result);
      onImageEdited(result);
    }
  };

  return (
    <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-4">
      <h3 className="text-xl font-bold flex items-center gap-2">
        <Sparkles className="text-orange-500" />
        Editor de Fotos AI
      </h3>
      
      {!image ? (
        <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-slate-600 rounded-xl cursor-pointer hover:bg-slate-700/50 transition-colors">
          <Upload className="w-10 h-10 text-slate-500 mb-2" />
          <span className="text-slate-400">Subir foto para editar</span>
          <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
        </label>
      ) : (
        <div className="relative group rounded-xl overflow-hidden aspect-video bg-black flex items-center justify-center">
          <img src={image} alt="To edit" className="max-h-full object-contain" />
          <button 
            onClick={() => setImage(null)}
            className="absolute top-2 right-2 bg-red-500/80 p-1 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
          >
            ×
          </button>
        </div>
      )}

      {image && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ej: 'Añade un filtro retro' o 'Borra el fondo'..."
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 outline-none"
            />
            <button
              onClick={handleEdit}
              disabled={isEditing || !prompt}
              className="bg-orange-600 hover:bg-orange-700 disabled:bg-slate-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition-colors"
            >
              {isEditing ? <Loader2 className="animate-spin" /> : <Wand2 />}
              {isEditing ? 'Editando...' : 'Aplicar AI'}
            </button>
          </div>
          <p className="text-xs text-slate-400">Impulsado por Gemini 2.5 Flash Image</p>
        </div>
      )}
    </div>
  );
};

export default ImageEditor;
