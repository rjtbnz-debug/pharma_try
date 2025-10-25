import { useEffect, useState, type ChangeEvent } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import type { Medicine, MedicineUpsertPayload } from '../../api/types';

const createEmptyBatch = (): MedicineUpsertPayload['batches'][number] => ({
  batchNumber: '',
  quantity: 0,
  manufacturedAt: null,
  expiresAt: '',
});

const buildDefaultValues = (medicine?: Medicine | null): MedicineUpsertPayload => {
  if (!medicine) {
    return {
      name: '',
      sku: '',
      description: '',
      category: '',
      imageUrl: null,
      stock: 0,
      lowStockThreshold: 10,
      batches: [createEmptyBatch()],
      removeImage: false,
    };
  }

  return {
    id: medicine.id,
    name: medicine.name,
    sku: medicine.sku,
    description: medicine.description ?? '',
    category: medicine.category ?? '',
    imageUrl: medicine.imageUrl ?? null,
    stock: medicine.stock,
    lowStockThreshold: medicine.lowStockThreshold,
    batches: medicine.batches?.length
      ? medicine.batches.map((batch) => ({
          id: batch.id,
          batchNumber: batch.batchNumber,
          quantity: batch.quantity,
          manufacturedAt: batch.manufacturedAt ?? null,
          expiresAt: batch.expiresAt,
        }))
      : [createEmptyBatch()],
    removeImage: false,
  };
};

type MedicineFormProps = {
  mode: 'create' | 'edit';
  initialData?: Medicine | null;
  onSave: (payload: MedicineUpsertPayload) => Promise<void>;
  onCancel: () => void;
  onUploadImage: (file: File) => Promise<string>;
};

function MedicineForm({ mode, initialData, onSave, onCancel, onUploadImage }: MedicineFormProps) {
  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<MedicineUpsertPayload>({
    mode: 'onChange',
    defaultValues: buildDefaultValues(initialData),
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'batches' });
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    reset(buildDefaultValues(initialData));
  }, [initialData, reset]);

  const imageUrl = watch('imageUrl');

  const handleImageSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const url = await onUploadImage(file);
      setValue('imageUrl', url);
      setValue('removeImage', false);
      toast.success('Image uploaded');
    } catch (error) {
      console.error(error);
      toast.error('Failed to upload image');
    } finally {
      setIsUploading(false);
      event.target.value = '';
    }
  };

  const submit = handleSubmit(async (values) => {
    const payload: MedicineUpsertPayload = {
      ...values,
      batches: values.batches.map((batch) => ({
        ...batch,
        manufacturedAt: batch.manufacturedAt || null,
      })),
    };
    await onSave(payload);
  });

  return (
    <div className="card" style={{ padding: '1.75rem', marginBottom: '2rem' }}>
      <div className="section-header" style={{ marginBottom: '1.75rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>{mode === 'create' ? 'Add medicine' : 'Edit medicine'}</h2>
          <p style={{ margin: '0.35rem 0 0', color: '#6b7280' }}>
            Maintain medicine details, inventory and batch level data.
          </p>
        </div>
      </div>
      <form onSubmit={submit} className="grid" style={{ gap: '1.75rem' }}>
        <div className="grid two">
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span>Name *</span>
            <input
              className="input"
              placeholder="Medicine name"
              {...register('name', { required: 'Name is required' })}
            />
            {errors.name && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.name.message}</span>}
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span>SKU *</span>
            <input
              className="input"
              placeholder="SKU / Identifier"
              {...register('sku', { required: 'SKU is required' })}
            />
            {errors.sku && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.sku.message}</span>}
          </label>
        </div>
        <div className="grid two">
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span>Category</span>
            <input className="input" placeholder="Category" {...register('category')} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span>Default stock *</span>
            <input
              type="number"
              className="input"
              placeholder="Total stock"
              min={0}
              {...register('stock', {
                valueAsNumber: true,
                required: 'Stock level is required',
                min: { value: 0, message: 'Stock must be positive' },
              })}
            />
            {errors.stock && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.stock.message}</span>}
          </label>
        </div>
        <div className="grid two">
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span>Low stock threshold *</span>
            <input
              type="number"
              className="input"
              placeholder="Notify at stock"
              min={0}
              {...register('lowStockThreshold', {
                valueAsNumber: true,
                required: 'Threshold is required',
                min: { value: 0, message: 'Threshold must be positive' },
              })}
            />
            {errors.lowStockThreshold && (
              <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.lowStockThreshold.message}</span>
            )}
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span>Description</span>
            <textarea
              className="input"
              rows={4}
              placeholder="Short description"
              {...register('description')}
            />
          </label>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <span style={{ fontWeight: 600 }}>Image</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {imageUrl ? (
              <img
                src={imageUrl}
                alt="Medicine"
                style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: '0.75rem' }}
              />
            ) : (
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: '0.75rem',
                  background: '#e5e7eb',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#6b7280',
                  fontSize: '0.75rem',
                }}
              >
                No image
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <label className="btn btn-secondary">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  style={{ display: 'none' }}
                />
                {isUploading ? 'Uploading...' : imageUrl ? 'Replace image' : 'Upload image'}
              </label>
              {imageUrl && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setValue('imageUrl', null);
                    setValue('removeImage', true);
                  }}
                  disabled={isUploading}
                >
                  Remove image
                </button>
              )}
            </div>
          </div>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>Batches</h3>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => append(createEmptyBatch())}
            >
              Add batch
            </button>
          </div>
          <div className="divider" />
          <div className="grid" style={{ gap: '1.25rem' }}>
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="grid two"
                style={{ border: '1px solid #e5e7eb', borderRadius: '0.75rem', padding: '1rem', gap: '1rem' }}
              >
                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <span>Batch number *</span>
                  <input
                    className="input"
                    placeholder="Batch identifier"
                    {...register(`batches.${index}.batchNumber` as const, {
                      required: 'Batch number is required',
                    })}
                  />
                  {errors.batches?.[index]?.batchNumber && (
                    <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>
                      {errors.batches[index]?.batchNumber?.message}
                    </span>
                  )}
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <span>Quantity *</span>
                  <input
                    type="number"
                    className="input"
                    min={0}
                    {...register(`batches.${index}.quantity` as const, {
                      valueAsNumber: true,
                      required: 'Quantity is required',
                      min: { value: 0, message: 'Quantity must be positive' },
                    })}
                  />
                  {errors.batches?.[index]?.quantity && (
                    <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>
                      {errors.batches[index]?.quantity?.message}
                    </span>
                  )}
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <span>Manufactured at</span>
                  <input
                    type="date"
                    className="input"
                    {...register(`batches.${index}.manufacturedAt` as const)}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <span>Expires at *</span>
                  <input
                    type="date"
                    className="input"
                    {...register(`batches.${index}.expiresAt` as const, {
                      required: 'Expiry date is required',
                    })}
                  />
                  {errors.batches?.[index]?.expiresAt && (
                    <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>
                      {errors.batches[index]?.expiresAt?.message}
                    </span>
                  )}
                </label>
                {fields.length > 1 && (
                  <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => remove(index)}
                    >
                      Remove batch
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting || isUploading}>
            {isSubmitting ? 'Saving...' : mode === 'create' ? 'Create medicine' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default MedicineForm;
