'use client';

import * as React from 'react';
import { it } from 'date-fns/locale';
import { CalendarDays } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
    commitSmartInput,
    dateFromSmartValue,
    formatSmartDateValue,
    smartValueFromDate,
} from '@/lib/forms/smart-date-time';
import { cn } from '@/lib/utils';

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
    className,
    ...props
}: SmartDateInputProps) {
    const formattedValue = formatSmartDateValue(value);
    const [text, setText] = React.useState(formattedValue);
    const [error, setError] = React.useState<string | null>(null);
    const [calendarOpen, setCalendarOpen] = React.useState(false);
    const selectedDate = dateFromSmartValue(value);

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
            <div className="relative">
                <Input
                    {...props}
                    id={id}
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder={placeholder}
                    required={required}
                    value={text}
                    className={cn('pr-10', className)}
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
                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={props.disabled}
                            className="absolute right-0.5 top-1/2 h-8 w-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            aria-label="Scegli la data dal calendario"
                        >
                            <CalendarDays className="h-4 w-4" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-auto p-0">
                        <Calendar
                            mode="single"
                            locale={it}
                            selected={selectedDate}
                            defaultMonth={selectedDate ?? referenceDate ?? new Date()}
                            onSelect={date => {
                                if (!date) return;
                                const nextValue = smartValueFromDate(date);
                                setText(formatSmartDateValue(nextValue));
                                setError(null);
                                onValueChange(nextValue);
                                onValidityChange(true);
                                setCalendarOpen(false);
                            }}
                        />
                    </PopoverContent>
                </Popover>
            </div>
            {error && (
                <p id={errorId} className="text-xs text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}
