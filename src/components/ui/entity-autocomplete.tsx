'use client';

import { useId, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';

import { Input } from '@/components/ui/input';
import {
    filterEntityOptions,
    resolveEntityOption,
    updateEntityAutocompleteText,
    type EntityAutocompleteOption,
    type EntityAutocompleteValue,
} from '@/lib/forms/entity-autocomplete';
import { cn } from '@/lib/utils';

export type EntityAutocompleteProps = {
    id: string;
    value: EntityAutocompleteValue;
    options: EntityAutocompleteOption[];
    placeholder: string;
    disabled?: boolean;
    required?: boolean;
    invalid?: boolean;
    className?: string;
    inputClassName?: string;
    emptyMessage?: string;
    onChange: (value: EntityAutocompleteValue) => void;
};

export function EntityAutocomplete({
    id,
    value,
    options,
    placeholder,
    disabled = false,
    required = false,
    invalid = false,
    className,
    inputClassName,
    emptyMessage = 'Nessun risultato',
    onChange,
}: EntityAutocompleteProps) {
    const listId = useId();
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const filteredOptions = useMemo(
        () => filterEntityOptions(value.text, options),
        [options, value.text]
    );
    const activeOption = filteredOptions[activeIndex];

    const selectOption = (option: EntityAutocompleteOption) => {
        onChange({ text: option.label, selectedId: option.id });
        setOpen(false);
        setActiveIndex(0);
    };

    return (
        <div className={cn('relative min-w-0', className)}>
            <Input
                id={id}
                className={cn('w-full pr-9', inputClassName)}
                type="text"
                autoComplete="off"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={open}
                aria-controls={listId}
                aria-activedescendant={open && activeOption ? `${listId}-${activeOption.id}` : undefined}
                aria-invalid={invalid}
                placeholder={placeholder}
                value={value.text}
                disabled={disabled}
                required={required}
                onFocus={() => {
                    setOpen(true);
                    setActiveIndex(0);
                }}
                onBlur={() => {
                    const exactOption = value.selectedId ? null : resolveEntityOption(value.text, options);
                    if (exactOption) onChange({ text: exactOption.label, selectedId: exactOption.id });
                    setOpen(false);
                }}
                onChange={event => {
                    onChange(updateEntityAutocompleteText(value, event.target.value));
                    setOpen(true);
                    setActiveIndex(0);
                }}
                onKeyDown={event => {
                    if (event.key === 'ArrowDown') {
                        event.preventDefault();
                        setOpen(true);
                        setActiveIndex(index => Math.min(index + 1, Math.max(filteredOptions.length - 1, 0)));
                    } else if (event.key === 'ArrowUp') {
                        event.preventDefault();
                        setOpen(true);
                        setActiveIndex(index => Math.max(index - 1, 0));
                    } else if (event.key === 'Enter' && open && activeOption) {
                        event.preventDefault();
                        selectOption(activeOption);
                    } else if (event.key === 'Escape') {
                        setOpen(false);
                    }
                }}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">
                {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </span>

            {open && !disabled && (
                <div
                    id={listId}
                    role="listbox"
                    className="absolute z-[70] mt-1 max-h-60 w-full overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lg"
                >
                    {filteredOptions.length === 0 ? (
                        <p className="px-3 py-4 text-center text-sm text-muted-foreground">
                            {emptyMessage}
                        </p>
                    ) : filteredOptions.map((option, index) => {
                        const selected = option.id === value.selectedId;
                        return (
                            <div
                                key={option.id}
                                id={`${listId}-${option.id}`}
                                role="option"
                                aria-selected={selected}
                                className={cn(
                                    'relative cursor-pointer rounded-sm px-3 py-2 pr-9 text-sm outline-none',
                                    index === activeIndex && 'bg-accent text-accent-foreground'
                                )}
                                onMouseDown={event => event.preventDefault()}
                                onMouseEnter={() => setActiveIndex(index)}
                                onClick={() => selectOption(option)}
                            >
                                <p className="truncate font-medium">{option.title || option.label}</p>
                                {option.description && (
                                    <p className="truncate text-xs text-muted-foreground">
                                        {option.description}
                                    </p>
                                )}
                                {selected && (
                                    <Check className="absolute right-3 top-1/2 size-4 -translate-y-1/2" />
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
