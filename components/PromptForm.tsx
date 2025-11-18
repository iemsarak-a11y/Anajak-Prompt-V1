
import React, { useState, useEffect, useCallback } from 'react';
import type { NewPrompt, Prompt } from '../types';
import { ImageIcon, SaveIcon, CancelIcon } from './Icons';

interface PromptFormProps {
  onSave: (prompt: NewPrompt | Prompt) => void;
  editingPrompt: Prompt | null;
  onCancelEdit: () => void;
}

export const PromptForm: React.FC<PromptFormProps> = ({ onSave, editingPrompt, onCancelEdit }) => {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (editingPrompt) {
      setTitle(editingPrompt.title);
      setText(editingPrompt.text);
      setImage(editingPrompt.image);
    } else {
      setTitle('');
      setText('');
      setImage(null);
    }
  }, [editingPrompt]);

  const processFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };
  
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };
  
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !text.trim()) {
      alert('Please fill in both title and prompt text.');
      return;
    }
    
    if (editingPrompt) {
      onSave({ ...editingPrompt, title, text, image });
    } else {
      onSave({ title, text, image });
    }

    // Reset form fields
    setTitle('');
    setText('');
    setImage(null);
    // Clear the file input
    const fileInput = document.getElementById('image-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleCancel = () => {
    onCancelEdit();
    setTitle('');
    setText('');
    setImage(null);
  };

  return (
    <div className="sticky top-24">
      <form onSubmit={handleSubmit} className="bg-gray-800 p-6 rounded-lg shadow-xl space-y-6 border border-gray-700">
        <h2 className="text-xl font-semibold text-white">{editingPrompt ? 'Edit Prompt' : 'Create New Prompt'}</h2>
        
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-1">Title</label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 text-white rounded-md px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
            placeholder="e.g., Sci-Fi Cityscape"
            required
          />
        </div>

        <div>
          <label htmlFor="prompt-text" className="block text-sm font-medium text-gray-300 mb-1">Prompt Text</label>
          <textarea
            id="prompt-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            className="w-full bg-gray-700 border border-gray-600 text-white rounded-md px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
            placeholder="Describe your creative vision..."
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Inspiration Image (Optional)</label>
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-600 border-dashed rounded-md transition-colors ${isDragging ? 'border-indigo-500 bg-gray-700/50' : ''}`}
          >
            {image ? (
              <div className="relative group">
                <img src={image} alt="Preview" className="h-48 w-auto object-cover rounded-md mx-auto"/>
                <button 
                  type="button" 
                  onClick={() => setImage(null)} 
                  className="absolute top-1 right-1 bg-red-600/70 hover:bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <CancelIcon className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-1 text-center">
                <ImageIcon className="mx-auto h-12 w-12 text-gray-500"/>
                <div className="flex text-sm text-gray-400">
                  <label htmlFor="image-upload" className="relative cursor-pointer bg-gray-800 rounded-md font-medium text-indigo-400 hover:text-indigo-300 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-gray-800 focus-within:ring-indigo-500">
                    <span>Upload a file</span>
                    <input id="image-upload" name="image-upload" type="file" className="sr-only" accept="image/*" onChange={handleImageUpload} />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <button type="submit" className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-indigo-500 transition">
            <SaveIcon className="w-5 h-5 mr-2" />
            {editingPrompt ? 'Update Prompt' : 'Save Prompt'}
          </button>
          {editingPrompt && (
            <button type="button" onClick={handleCancel} className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-gray-600 text-sm font-medium rounded-md shadow-sm text-gray-300 bg-gray-700 hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-gray-500 transition">
              <CancelIcon className="w-5 h-5 mr-2" />
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
};