import { ChangeEvent, FormEvent, useState } from 'react';
import { InventoryPayload } from '../types';

interface InventoryFormProps {
  onSubmit: (payload: InventoryPayload) => Promise<void> | void;
  submitting?: boolean;
}

const UNITS = ['boxes', 'bottles', 'units', 'strips'];

const DEFAULT_FORM: InventoryPayload = {
  name: '',
  quantity: 0,
  threshold: 0,
  unit: UNITS[0],
};

export function InventoryForm({ onSubmit, submitting = false }: InventoryFormProps) {
  const [form, setForm] = useState<InventoryPayload>(() => ({ ...DEFAULT_FORM }));

  const handleChange = (key: keyof InventoryPayload) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = event.target.value;
    setForm((prev) => ({
      ...prev,
      [key]: key === 'quantity' || key === 'threshold' ? Number(value) : value,
    }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.name || form.quantity < 0 || form.threshold < 0) {
      return;
    }

    await onSubmit(form);
    setForm({ ...DEFAULT_FORM });
  };

  return (
    <form className="inventory-form" onSubmit={handleSubmit}>
      <label>
        Item name
        <input
          name="name"
          autoComplete="off"
          placeholder="e.g. Paracetamol 650mg"
          value={form.name}
          onChange={handleChange('name')}
          required
        />
      </label>
      <label>
        On-hand quantity
        <input
          name="quantity"
          type="number"
          min={0}
          value={form.quantity}
          onChange={handleChange('quantity')}
          required
        />
      </label>
      <label>
        Reorder alert threshold
        <input
          name="threshold"
          type="number"
          min={0}
          value={form.threshold}
          onChange={handleChange('threshold')}
          required
        />
      </label>
      <label>
        Unit
        <select name="unit" value={form.unit} onChange={handleChange('unit')}>
          {UNITS.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="button-primary" disabled={submitting}>
        {submitting ? 'Saving…' : 'Log inventory'}
      </button>
    </form>
  );
}
