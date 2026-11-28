import { useEffect, useMemo } from 'react';
import { FiImage } from 'react-icons/fi';
import clsx from 'clsx';
import styles from './ImageInput.module.css';
import Button from '../Button/Button';
import { useUiTexts } from '../UiProvider/uiTexts';

// Picks one image, with a preview. Inside a FormField like any control (it gets the field's id, label and error).
// src: the image there is now (an address, e.g. serverFileUrl(user.avatarUrl)), shown until something else is chosen.
// value: undefined = keep src, a File = the new image, null = removed. onChange(file | null) reports a choice.
// accept: the file types offered by the browser's file dialog ('image/png,image/jpeg'); the server still checks.
// The real file input is visually hidden but focusable; the visible "Choose image" is a second label of it, so a
// click opens the file dialog and keyboard focus shows on it.
const ImageInput = ({
    src,
    value,
    onChange,
    accept = 'image/*',
    id,
    invalid = false,
    chooseText,
    changeText,
    removeText,
    className,
    ...rest
}) => {
    const texts = useUiTexts();
    // One address per chosen file, released when it changes (a new address per render would leak memory)
    const fileUrl = useMemo(() => (value instanceof Blob ? URL.createObjectURL(value) : null), [value]);
    useEffect(() => () => {
        if (fileUrl) {
            URL.revokeObjectURL(fileUrl);
        }
    }, [fileUrl]);

    const shown = value === undefined ? src : fileUrl;

    return (
        <div className={clsx(styles.root, className)}>
            <div className={clsx(styles.preview, invalid && styles.invalid)}>
                {shown ? <img src={shown} alt="" className={styles.image} /> : <FiImage aria-hidden="true" className={styles.placeholder} />}
            </div>
            <div className={styles.actions}>
                <input
                    id={id}
                    type="file"
                    accept={accept}
                    className={styles.input}
                    aria-invalid={invalid || undefined}
                    onChange={(event) => {
                        const [file] = event.target.files;
                        // Cleared, so choosing the same file again (after removing it) still reports a change
                        event.target.value = '';
                        if (file) {
                            onChange(file);
                        }
                    }}
                    {...rest}
                />
                <label htmlFor={id} className={styles.choose}>{shown ? (changeText ?? texts.changeImage) : (chooseText ?? texts.chooseImage)}</label>
                {shown && <Button variant="ghost" size="sm" onClick={() => onChange(null)}>{removeText ?? texts.removeImage}</Button>}
            </div>
        </div>
    );
};

export default ImageInput;
