import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Gesture } from '../types/gesture';

export function useGestures() {
  const [gestures, setGestures] = useState<Gesture[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchGestures = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('gestures')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching gestures:', error);
    } else {
      setGestures(data || []);
    }
    setLoading(false);
  };

  const addGesture = async (binaryCode: string, phrase: string) => {
    const { error } = await supabase
      .from('gestures')
      .insert({ binary_code: binaryCode, phrase });

    if (error) {
      console.error('Error adding gesture:', error);
      throw error;
    }
    await fetchGestures();
  };

  const updateGesture = async (id: string, phrase: string) => {
    const { error } = await supabase
      .from('gestures')
      .update({ phrase, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error updating gesture:', error);
      throw error;
    }
    await fetchGestures();
  };

  const deleteGesture = async (id: string) => {
    const { error } = await supabase
      .from('gestures')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting gesture:', error);
      throw error;
    }
    await fetchGestures();
  };

  useEffect(() => {
    fetchGestures();
  }, []);

  return {
    gestures,
    loading,
    addGesture,
    updateGesture,
    deleteGesture,
    refreshGestures: fetchGestures,
  };
}
