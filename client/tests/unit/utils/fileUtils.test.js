import { saveFile } from '@/utils/fileUtils';

describe('saveFile', () => {
    test('downloads the file under the name, then releases it', () => {
        vi.useFakeTimers();
        URL.createObjectURL = vi.fn(() => 'blob:file-1');
        URL.revokeObjectURL = vi.fn();
        let clicked;
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function remember() {
            clicked = { href: this.href, download: this.download, inPage: document.body.contains(this) };
        });
        const blob = new Blob(['%PDF'], { type: 'application/pdf' });

        saveFile(blob, 'report.pdf');

        expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
        expect(clicked).toEqual({ href: 'blob:file-1', download: 'report.pdf', inPage: true });
        expect(document.querySelector('a[download]')).toBeNull();
        expect(URL.revokeObjectURL).not.toHaveBeenCalled();
        vi.runAllTimers();
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:file-1');

        click.mockRestore();
        vi.useRealTimers();
    });
});
