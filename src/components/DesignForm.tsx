import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';

const ROOM_TYPES = [
  "Living Room",
  "Bedroom",
  "Kitchen",
  "Dining Room",
  "Office",
  "Kids Playroom",
  "Bathroom",
  "Outdoor Space"
];

interface DesignFormProps {
  budget: string;
  setBudget: (val: string) => void;
  stores: string[];
  setStores: (val: string[]) => void;
  colorScheme: string;
  setColorScheme: (val: string) => void;
  style: string;
  setStyle: (val: string) => void;
  roomType: string;
  setRoomType: (val: string) => void;
}

const STYLES = [
  "Mid-Century Modern",
  "Scandinavian",
  "Industrial",
  "Bohemian",
  "Minimalist",
  "Coastal",
  "Art Deco",
  "Japandi"
];

const COLORS = [
  { name: "Warm Neutrals", value: "warm-neutrals", class: "bg-[#E6D5B8]" },
  { name: "Cool Blues", value: "cool-blues", class: "bg-[#A3C7D6]" },
  { name: "Forest Greens", value: "forest-greens", class: "bg-[#4E6C50]" },
  { name: "Terracotta", value: "terracotta", class: "bg-[#C04A31]" },
  { name: "Monochrome", value: "monochrome", class: "bg-[#333333]" },
  { name: "Pastel Dream", value: "pastels", class: "bg-[#F9F5EB]" },
];

export const DesignForm: React.FC<DesignFormProps> = ({
  budget, setBudget, stores, setStores, colorScheme, setColorScheme, style, setStyle, roomType, setRoomType
}) => {
  const [storeInput, setStoreInput] = React.useState("");

  const addStore = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && storeInput.trim()) {
      if (!stores.includes(storeInput.trim())) {
        setStores([...stores, storeInput.trim()]);
      }
      setStoreInput("");
    }
  };

  const removeStore = (store: string) => {
    setStores(stores.filter(s => s !== store));
  };

  return (
    <div className="space-y-6 p-6 bg-white/50 backdrop-blur-xl rounded-3xl border border-zinc-200 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2">
          <Label htmlFor="roomType">Room Type</Label>
          <Select value={roomType} onValueChange={setRoomType}>
            <SelectTrigger id="roomType" className="rounded-xl">
              <SelectValue placeholder="Select room type" />
            </SelectTrigger>
            <SelectContent>
              {ROOM_TYPES.map(t => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="style">Design Style</Label>
          <Select value={style} onValueChange={setStyle}>
            <SelectTrigger id="style" className="rounded-xl">
              <SelectValue placeholder="Select a style" />
            </SelectTrigger>
            <SelectContent>
              {STYLES.map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Label htmlFor="budget">Budget Range</Label>
            <span className="text-sm font-bold text-zinc-900">
              ${Number(budget).toLocaleString()}
            </span>
          </div>
          <input 
            id="budget"
            type="range"
            min="500"
            max="100000"
            step="500"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="w-full h-2 bg-zinc-100 rounded-lg appearance-none cursor-pointer accent-zinc-900"
          />
          <div className="flex justify-between text-[10px] text-zinc-400 font-medium">
            <span>$500</span>
            <span>$100k</span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Preferred Stores</Label>
        <div className="flex flex-wrap gap-2 mb-2">
          {stores.map(s => (
            <Badge key={s} variant="secondary" className="pl-3 pr-1 py-1 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200">
              {s}
              <button onClick={() => removeStore(s)} className="ml-1 p-0.5 hover:text-red-500 transition-colors">
                <X size={14} />
              </button>
            </Badge>
          ))}
        </div>
        <Input 
          placeholder="Type store name and press Enter"
          value={storeInput}
          onChange={(e) => setStoreInput(e.target.value)}
          onKeyDown={addStore}
          className="rounded-xl"
        />
      </div>

      <div className="space-y-3">
        <Label>Color Palette</Label>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {COLORS.map(c => (
            <button
              key={c.value}
              onClick={() => setColorScheme(c.name)}
              className={`group relative flex flex-col items-center gap-2 transition-all ${colorScheme === c.name ? 'scale-105' : 'opacity-70 hover:opacity-100'}`}
            >
              <div className={`w-12 h-12 rounded-full border-2 ${colorScheme === c.name ? 'border-zinc-900 shadow-lg' : 'border-transparent'} ${c.class}`} />
              <span className="text-[10px] font-medium text-center leading-tight">{c.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
