import { withoutEmpty } from '@/utils/listUtils';

describe('withoutEmpty', () => {
    test('leaves out empty strings, null and undefined; keeps 0 and false', () => {
        expect(withoutEmpty({ page: 1, search: '', role: null, status: undefined, limit: 0, archived: false }))
            .toEqual({ page: 1, limit: 0, archived: false });
    });

    test('no parameters: nothing', () => {
        expect(withoutEmpty()).toEqual({});
    });
});
