import React, { useState } from 'react';
import type { Prompt } from '../types';
import { TrashIcon, EditIcon, CopyIcon, CheckIcon, ImageIcon } from './Icons';

interface PromptCardProps {
  prompt: Prompt;
  onDelete: (id: string) => void;
  onEdit: (prompt: Prompt) => void;
  viewMode: 'list' | 'grid';
}

export const PromptCard: React.FC<PromptCardProps> = ({ prompt, onDelete, onEdit, viewMode }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(prompt.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  const formattedDate = new Date(prompt.createdAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const isListView = viewMode === 'list';

  const ActionButtonsList = () => (
    <div className="flex items-center flex-shrink-0 space-x-2">
      <button 
        onClick={handleCopy}
        className="flex items-center text-gray-400 hover:text-green-400 transition-colors duration-200 p-1.5 rounded-full bg-gray-700/50 hover:bg-gray-700"
        title="Copy prompt text"
      >
        {copied ? <CheckIcon className="w-4 h-4 text-green-400" /> : <CopyIcon className="w-4 h-4" />}
      </button>
      <button 
        onClick={() => onEdit(prompt)}
        className="text-gray-400 hover:text-blue-400 transition-colors duration-200 p-1.5 rounded-full bg-gray-700/50 hover:bg-gray-700"
        title="Edit prompt"
      >
        <EditIcon className="w-4 h-4" />
      </button>
      <button 
        onClick={() => onDelete(prompt.id)}
        className="text-gray-400 hover:text-red-400 transition-colors duration-200 p-1.5 rounded-full bg-gray-700/50 hover:bg-gray-700"
        title="Delete prompt"
      >
        <TrashIcon className="w-4 h-4" />
      </button>
    </div>
  );

  if (isListView) {
    // Compact "small list" view
    return (
      <div className="bg-gray-800 rounded-lg shadow-sm overflow-hidden border border-gray-700 transition-all hover:border-indigo-500/50 hover:bg-gray-800/50 flex items-center p-3 space-x-4">
        {prompt.image ? (
          <img 
            className="w-12 h-12 object-cover rounded flex-shrink-0 bg-gray-700"
            src={prompt.image} 
            alt={prompt.title} 
          />
        ) : (
          <div className="w-12 h-12 flex-shrink-0 bg-gray-700 rounded flex items-center justify-center">
            <ImageIcon className="w-6 h-6 text-gray-500" />
          </div>
        )}
        <div className="flex-grow min-w-0">
          <h3 className="text-sm font-semibold text-white truncate" title={prompt.title}>
            {prompt.title}
          </h3>
          <p className="text-xs text-gray-500">{formattedDate}</p>
        </div>
        <ActionButtonsList />
      </div>
    );
  }

  // "Small" Grid view
  return (
    <div className="group relative bg-gray-800 rounded-lg shadow-lg overflow-hidden border border-gray-700 transition-all hover:border-indigo-500/50 hover:shadow-indigo-500/10 flex flex-col">
      <div className="aspect-[2/3] bg-gray-700">
        {prompt.image ? (
          <img 
            className="aspect-[2/3] object-cover"
            src={prompt.image} 
            alt={prompt.title} 
          />
        ) : (
           <div className="w-full h-full flex items-center justify-center bg-gray-800">
            <ImageIcon className="w-10 h-10 text-gray-600" />
          </div>
        )}
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
        <h3 className="text-xs font-semibold text-white truncate" title={prompt.title}>
          {prompt.title}
        </h3>
      </div>
      
      {/* Action buttons appear on hover over the entire card */}
      <div className="absolute top-2 right-2 flex flex-col space-y-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button 
            onClick={handleCopy}
            className="flex items-center text-gray-200 hover:text-green-400 transition-colors duration-200 p-1.5 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-sm"
            title="Copy prompt text"
        >
            {copied ? <CheckIcon className="w-4 h-4 text-green-400" /> : <CopyIcon className="w-4 h-4" />}
        </button>
        <button 
            onClick={() => onEdit(prompt)}
            className="text-gray-200 hover:text-blue-400 transition-colors duration-200 p-1.5 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-sm"
            title="Edit prompt"
        >
            <EditIcon className="w-4 h-4" />
        </button>
        <button 
            onClick={() => onDelete(prompt.id)}
            className="text-gray-400 hover:text-red-400 transition-colors duration-200 p-1.5 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-sm"
            title="Delete prompt"
        >
            <TrashIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
