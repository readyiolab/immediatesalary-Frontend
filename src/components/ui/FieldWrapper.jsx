import { Field, FieldLabel, FieldContent } from './field';

export function FieldWrapper({ label, required, children, ...props }) {
  return (
    <Field {...props}>
      {label && (
        <FieldLabel>
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </FieldLabel>
      )}
      <FieldContent>{children}</FieldContent>
    </Field>
  );
}
