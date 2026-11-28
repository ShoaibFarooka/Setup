import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormField, ImageInput } from '@/components/ui';

// Controlled like in a form: value undefined (keep src) / File (new) / null (removed)
const Picker = ({ src, onChange = () => {}, error }) => {
    const [value, setValue] = useState(undefined);
    return (
        <FormField label="Avatar" hint="PNG or JPEG" error={error}>
            <ImageInput
                src={src}
                value={value}
                accept="image/png,image/jpeg"
                onChange={(next) => {
                    setValue(next);
                    onChange(next);
                }}
            />
        </FormField>
    );
};
const preview = () => document.querySelector('img');
const file = new File(['png-bytes'], 'avatar.png', { type: 'image/png' });

describe('ImageInput', () => {
    beforeEach(() => {
        URL.createObjectURL = vi.fn(() => 'blob:preview-1');
        URL.revokeObjectURL = vi.fn();
    });

    test('a labelled, described file input; no image yet: a placeholder and "Choose image"', () => {
        render(<Picker />);
        const input = screen.getByLabelText(/^Avatar/);

        expect(input).toHaveAttribute('type', 'file');
        expect(input).toHaveAttribute('accept', 'image/png,image/jpeg');
        expect(input).toHaveAccessibleDescription('PNG or JPEG');
        expect(preview()).toBeNull();
        expect(screen.getByText('Choose image')).toBeInTheDocument();
    });

    test('shows the current image; a chosen file replaces it, Remove clears it and releases its preview', async () => {
        const onChange = vi.fn();
        const user = userEvent.setup();
        const { unmount } = render(<Picker src="https://example.com/a.png" onChange={onChange} />);
        expect(preview()).toHaveAttribute('src', 'https://example.com/a.png');
        expect(screen.getByText('Change image')).toBeInTheDocument();

        await user.upload(screen.getByLabelText(/^Avatar/), file);
        expect(onChange).toHaveBeenLastCalledWith(file);
        expect(preview()).toHaveAttribute('src', 'blob:preview-1');

        await user.click(screen.getByRole('button', { name: 'Remove image' }));
        expect(onChange).toHaveBeenLastCalledWith(null);
        expect(preview()).toBeNull();
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1');
        unmount();
    });

    // The input is cleared after each choice, so the browser reports the same file again
    test('choosing the same file again after removing it still counts', async () => {
        const onChange = vi.fn();
        const user = userEvent.setup();
        render(<Picker onChange={onChange} />);

        await user.upload(screen.getByLabelText(/^Avatar/), file);
        await user.click(screen.getByRole('button', { name: 'Remove image' }));
        await user.upload(screen.getByLabelText(/^Avatar/), file);

        expect(onChange.mock.calls.map(([value]) => value)).toEqual([file, null, file]);
    });

    test('an error in its FormField marks it invalid', () => {
        render(<Picker error="Choose an image" />);

        expect(screen.getByLabelText(/^Avatar/)).toBeInvalid();
    });
});
