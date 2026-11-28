// Saves a file the app received (api.file: a PDF, a CSV) under a name, as the browser's own download would
export const saveFile = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    // After the click has handed the file to the browser
    setTimeout(() => URL.revokeObjectURL(url), 0);
};
