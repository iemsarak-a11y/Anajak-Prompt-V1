import React, { useState, useEffect, useCallback } from 'react';
import { PromptForm } from './components/PromptForm';
import { PromptList } from './components/PromptList';
import { DeleteConfirmationModal } from './components/DeleteConfirmationModal';
import type { Prompt, NewPrompt } from './types';
import * as db from './services/db';
import { CheckIcon, CancelIcon } from './components/Icons';

// Make TypeScript aware of the global XLSX object from the CDN script
declare const XLSX: any;

// --- Toast Notification Component ---
interface ToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000); // Auto-dismiss after 5 seconds

    return () => {
      clearTimeout(timer);
    };
  }, [onClose]);

  const isSuccess = type === 'success';
  const baseClasses = "fixed top-5 right-5 z-50 max-w-sm w-full text-white rounded-md shadow-lg p-4 flex items-center border";
  const typeClasses = isSuccess 
    ? "bg-green-600/90 border-green-500" 
    : "bg-red-600/90 border-red-500";
  
  const iconWrapperClasses = isSuccess 
    ? "bg-green-800" 
    : "bg-red-800";

  return (
    <div 
      className={`${baseClasses} ${typeClasses}`}
      role="alert"
      aria-live="assertive"
    >
      <div className={`flex-shrink-0 flex items-center justify-center h-8 w-8 rounded-full ${iconWrapperClasses}`}>
        {isSuccess ? <CheckIcon className="w-5 h-5" /> : <CancelIcon className="w-5 h-5" />}
      </div>
      <div className="ml-3 mr-2">
        <p className="text-sm font-medium">{message}</p>
      </div>
      <div className="ml-auto">
        <button 
          onClick={onClose} 
          className="bg-transparent rounded-md p-1.5 text-white/80 hover:text-white inline-flex focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-current focus:ring-white"
          aria-label="Dismiss"
        >
          <CancelIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

const App: React.FC = () => {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [editingPrompt, setEditingPrompt] = useState<Prompt | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [promptToDelete, setPromptToDelete] = useState<Prompt | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);

  const refreshPrompts = useCallback(async () => {
    const allPrompts = await db.getPrompts();
    setPrompts(allPrompts);
  }, []);

  useEffect(() => {
    refreshPrompts();
  }, [refreshPrompts]);

  const handleSavePrompt = async (promptData: NewPrompt | Prompt) => {
    if ('id' in promptData) {
      await db.updatePrompt(promptData);
      setToast({ message: 'Prompt updated successfully!', type: 'success' });
    } else {
      await db.savePrompt(promptData);
      setToast({ message: 'Prompt saved successfully!', type: 'success' });
    }
    await refreshPrompts();
    setEditingPrompt(null);
  };

  const handleDeletePrompt = (id: string) => {
    const prompt = prompts.find(p => p.id === id);
    if (prompt) {
      setPromptToDelete(prompt);
    }
  };

  const handleConfirmDelete = async () => {
    if (promptToDelete) {
      await db.deletePrompt(promptToDelete.id);
      await refreshPrompts();
      setToast({ message: 'Prompt deleted successfully.', type: 'success' });
      setPromptToDelete(null); // Close modal
    }
  };

  const handleCancelDelete = () => {
    setPromptToDelete(null); // Close modal
  };

  const handleEditPrompt = (prompt: Prompt) => {
    setEditingPrompt(prompt);
  };
  
  const handleCancelEdit = () => {
    setEditingPrompt(null);
  };
  
  const processAndSavePrompts = async (importedData: any[]) => {
      try {
        // Basic validation for each prompt object
        const newPrompts: NewPrompt[] = importedData.map(item => {
          // For Excel, headers might be read as keys. For JSON, they are properties.
          const title = item.title || item.Title;
          const text = item.text || item.Text;
          if (typeof title === 'string' && typeof text === 'string') {
            return {
              title: title,
              text: text,
              // Image import from Excel is not supported, defaults to null
              image: typeof item.image === 'string' ? item.image : null,
            };
          }
          return null;
        }).filter(Boolean) as NewPrompt[];
        
        if (newPrompts.length === 0 && importedData.length > 0) {
          throw new Error("File contains data, but no valid prompts were found. Ensure columns are named 'title' and 'text'.");
        }
        
        if (newPrompts.length > 0) {
          await db.importPrompts(newPrompts);
          await refreshPrompts();
          setToast({ message: `${newPrompts.length} prompts imported successfully!`, type: 'success' });
        } else {
          setToast({ message: "No new prompts to import.", type: 'success' });
        }
      } catch (error) {
        console.error("Failed to process and save prompts:", error);
        setToast({ message: `Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
      }
  };


  const handleImport = (file: File) => {
    const reader = new FileReader();
    
    reader.onerror = () => {
      setToast({ message: "Error reading file.", type: 'error' });
    };

    try {
      if (file.name.endsWith('.json')) {
        reader.onload = (event) => {
          try {
            const importedData = JSON.parse(event.target?.result as string);
            if (!Array.isArray(importedData)) {
              throw new Error("Invalid JSON format: Expected an array of prompts.");
            }
            processAndSavePrompts(importedData);
          } catch (error) {
            console.error("Failed to import prompts from JSON:", error);
            setToast({ message: `Error importing file: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
          }
        };
        reader.readAsText(file);
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        reader.onload = (event) => {
          try {
            const data = new Uint8Array(event.target?.result as ArrayBuffer);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const importedData = XLSX.utils.sheet_to_json(worksheet);
            processAndSavePrompts(importedData);
          } catch (error) {
            console.error("Failed to import prompts from Excel:", error);
            setToast({ message: `Error importing file: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
          }
        };
        reader.readAsArrayBuffer(file);
      } else {
        throw new Error("Unsupported file type. Please upload a .json or .xlsx file.");
      }
    } catch (error) {
       setToast({ message: `Error: ${error instanceof Error ? error.message : 'An unknown error occurred'}`, type: 'error' });
    }
  };

  const filteredPrompts = prompts.filter(prompt =>
    prompt.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      <header className="bg-gray-800/50 backdrop-blur-sm shadow-lg sticky top-0 z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <h1 className="text-2xl font-bold text-indigo-400">
              <span className="text-white">ANAJAK</span> Prompt
            </h1>
            <p className="text-sm text-gray-400">&copy; ANAJAK team. Ver 1.0</p>
          </div>
        </div>
      </header>
      
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <PromptForm 
              onSave={handleSavePrompt} 
              editingPrompt={editingPrompt}
              onCancelEdit={handleCancelEdit}
            />
          </div>
          <div className="lg:col-span-2">
            <PromptList 
              prompts={filteredPrompts}
              totalPrompts={prompts.length}
              onDelete={handleDeletePrompt} 
              onEdit={handleEditPrompt}
              viewMode={viewMode}
              onSetViewMode={setViewMode}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onImport={handleImport}
            />
          </div>
        </div>
      </main>

      <DeleteConfirmationModal 
        isOpen={!!promptToDelete}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        promptTitle={promptToDelete?.title || ''}
      />
      
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default App;