'use client';

import { useState } from 'react';

export default function TimesheetPage() {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    hours: '',
    project: 'Presenza', // Default e non modificabile
    description: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Qui puoi aggiungere la logica per salvare i dati
    console.log('Dati del timesheet:', formData);
    alert('Ore aggiunte con successo!');
    // Reset del form dopo l'invio
    setFormData(prev => ({
      ...prev,
      hours: '',
      description: '',
    }));
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-black dark:text-white mb-8">
          Aggiunta Ore Timesheet
        </h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Campo Data */}
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Data
            </label>
            <input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-zinc-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-zinc-800 dark:border-zinc-600 dark:text-white"
              required
            />
          </div>

          {/* Campo Ore Lavorate */}
          <div>
            <label htmlFor="hours" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Ore Lavorate
            </label>
            <input
              type="number"
              id="hours"
              name="hours"
              value={formData.hours}
              onChange={handleChange}
              min="0.5"
              max="24"
              step="0.5"
              placeholder="8"
              className="w-full px-3 py-2 border border-zinc-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-zinc-800 dark:border-zinc-600 dark:text-white"
              required
            />
          </div>

          {/* Campo Commessa (predefinita e non modificabile) */}
          <div>
            <label htmlFor="project" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Commessa
            </label>
            <input
              type="text"
              id="project"
              name="project"
              value={formData.project}
              disabled
              className="w-full px-3 py-2 border border-zinc-300 rounded-md shadow-sm bg-zinc-100 text-zinc-500 cursor-not-allowed dark:bg-zinc-700 dark:border-zinc-600 dark:text-zinc-400"
            />
            <input type="hidden" name="project" value="Presenza" />
          </div>

          {/* Campo Descrizione (opzionale) */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Descrizione Attività
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              placeholder="Descrivi brevemente l'attività svolta..."
              className="w-full px-3 py-2 border border-zinc-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-zinc-800 dark:border-zinc-600 dark:text-white"
            />
          </div>

          {/* Nota: il flag "ore fatturabili" è stato rimosso come richiesto */}

          {/* Pulsante di invio */}
          <div className="pt-4">
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors font-medium"
            >
              Aggiungi Ore
            </button>
          </div>
        </form>

        {/* Informazioni aggiuntive */}
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-md">
          <h2 className="text-lg font-semibold text-blue-800 dark:text-blue-200 mb-2">
            Note
          </h2>
          <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
            <li>• La commessa è predefinita su "Presenza" e non può essere modificata</li>
            <li>• Il flag "ore fatturabili" è stato rimosso</li>
            <li>• Tutte le ore inserite saranno automaticamente associate alla commessa "Presenza"</li>
          </ul>
        </div>
      </div>
    </div>
  );
}