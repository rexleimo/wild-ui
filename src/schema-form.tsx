'use client';
import { useState } from 'react';
import { Form, type FormErrors } from './form.js';
import { Button } from './button.js';
import { useLocale } from './locale.js';

export type SchemaValues = Record<string, string | number | boolean>;
export interface SchemaField {
  name: string;
  label: string;
  type: 'text' | 'date' | 'textarea' | 'number' | 'checkbox' | 'select';
  required?: boolean;
  hint?: string;
  min?: number;
  max?: number;
  options?: readonly string[];
  visibleWhen?: { name: string; equals: SchemaValues[string] };
}
export interface SchemaFormProps {
  fields: readonly SchemaField[];
  initialValues?: SchemaValues;
  submitLabel?: string;
  onSubmit: (values: SchemaValues) => void | FormErrors | Promise<void | FormErrors>;
}

/** Conditions refer to earlier fields so a hidden parent cannot expose descendants. */
export function parseFields(value: unknown): SchemaField[] {
  if (!Array.isArray(value) || !value.length || value.length > 100) throw Error('fields');
  const seen = new Set<string>();
  for (const field of value) {
    if (!field || typeof field.name !== 'string' || !/^[a-zA-Z][\w.-]*$/.test(field.name)
      || field.name in Object.prototype || seen.has(field.name) || typeof field.label !== 'string' || !field.label.trim()
      || !['text','date','textarea','number','checkbox','select'].includes(field.type)
      || (field.hint !== undefined && typeof field.hint !== 'string')
      || (field.required !== undefined && typeof field.required !== 'boolean')
      || [field.min,field.max].some(n => n !== undefined && !Number.isFinite(n)) || field.min > field.max
      || (field.type === 'select' && (!Array.isArray(field.options) || !field.options.length ||
        !field.options.every((s: unknown) => typeof s === 'string' && s) || new Set(field.options).size !== field.options.length))
      || (field.visibleWhen !== undefined && (!seen.has(field.visibleWhen?.name) ||
        !['string','number','boolean'].includes(typeof field.visibleWhen.equals)))) throw Error('field ' + (seen.size + 1));
    seen.add(field.name);
  }
  return value;
}

export function SchemaForm({ fields, initialValues = {}, onSubmit, submitLabel }: SchemaFormProps) {
  const [values, setValues] = useState(initialValues);
  const en = useLocale() === 'en-US';
  const output: SchemaValues = {};
  const visible = parseFields(fields).filter(({ name, type, visibleWhen }) => {
    if (visibleWhen && output[visibleWhen.name] !== visibleWhen.equals) return false;
    const value = values[name] ?? (type === 'checkbox' ? false : '');
    output[name] = type === 'number' && value !== '' ? Number(value) : value;
    return true;
  });
  return <Form onSubmit={() => onSubmit(output)}
    actions={({ submitting }) => <Button type="submit">{submitting ? (en ? 'Saving…' : '保存中…') :
      submitLabel ?? (en ? 'Save' : '保存')}</Button>}>
    {visible.map(({ name, label, hint, required, type, min, max, options }) =>
      <Form.Field key={name} name={name} label={label} required={required} hint={hint}>
        {control => {
          const update = (value: string | boolean) => setValues({ ...values, [name]: value });
          const props = { ...control, className: 'rw-input', value: String(values[name] ?? ''),
            onChange: (e: { currentTarget: { value: string } }) => update(e.currentTarget.value) };
          if (type === 'select') return <select {...props}><option value="">{en ? 'Choose…' : '请选择'}</option>
            {options!.map(item => <option key={item}>{item}</option>)}</select>;
          if (type === 'textarea') return <textarea {...props} rows={3}/>;
          if (type === 'checkbox') return <input {...control} type="checkbox" checked={!!values[name]}
            onChange={e => update(e.currentTarget.checked)}/>;
          return <input {...props} type={type} min={min} max={max} step="any"/>;
        }}
      </Form.Field>)}
  </Form>;
}
