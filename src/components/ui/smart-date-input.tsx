'use client';

import * as React from 'react';

import { Input } from '@/components/ui/input';
import {
    commitSmartInput,
    formatSmartDateValue,
} from '@/lib/forms/smart-date-time';

export type SmartDateInputProps = Omit<
    React.ComponentProps<typeof Input>,
    'type' | 'value' | 'defaultValue' | 'onChange' | 'onBlur' | 'onKeyDown'
> & {
    value: string;
    onValueChange: (value: string) => void;
    onValidityChange: (valid: boolean) => void;
    referenceDate?: Date;
};

export function SmartDateInput({
    id,
    value,
    onValueChange,
    onValidityChange,
    referenceDate,
    required = false,
    placeholder = 'GG/MM/AAAA',
    ...props
}: SmartDateInputProps) {
    const formattedValue = formatSmartDateValue(value);
    const [text, setText] = React.useState(formattedValue);
    const [error, setError] = React.useState<string | null>(null);

    React.useEffect(() => {
        setText(formattedValue);
        setError(null);
    }, [formattedValue]);

    const commit = () => {
        if (!text.trim() && !required) {
            setText('');
            setError(null);
            onValueChange('');
            onValidityChange(true);
            return true;
        }

        const result = commitSmartInput(text, 'date', referenceDate);
        setText(result.text);
        setError(result.error);
        onValidityChange(result.valid);
        if (result.valid) onValueChange(result.value);
        return result.valid;
    };

    const errorId = id ? `${id}-error` : undefined;

    return (
        <div className="space-y-1">
            <Input
                {...props}
                id={id}
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder={placeholder}
                required={required}
                value={text}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : props['aria-describedby']}
                onChange={event => {
                    const nextText = event.target.value;
                    setText(nextText);
                    setError(null);
                    if (!nextText.trim() && !required) {
                        onValueChange('');
                        onValidityChange(true);
                    } else {
                        onValidityChange(nextText === formattedValue);
                    }
                }}
                onBlur={commit}
                onKeyDown={event => {
                    if (event.key === 'Tab') {
                        commit();
                    } else if (event.key === 'Enter') {
                        event.preventDefault();
                        commit();
                    }
                }}
            />
            {error && (
                <p id={errorId} className="text-xs text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}
