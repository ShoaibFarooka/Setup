import { lazy, Suspense } from 'react';
import clsx from 'clsx';
import styles from './Table.module.css';
import EmptyState from '../EmptyState/EmptyState';
import Skeleton from '../Skeleton/Skeleton';
import { useUiTexts } from '../UiProvider/uiTexts';

// Ant Design's table downloads the first time a table is shown, not with the first page (README "Performance")
const AntdTable = lazy(() => import('antd/es/table'));

// On phones each row is a card (Table.module.css): the first column is its title, the columns keyed 'status' and
// 'actions' sit beside the title, every other column is a line under it, named by its title (data-label). The
// cells keep their content and order; only the layout changes.
const cardColumns = (columns) => columns.map((column, index) => {
    const part = index === 0 ? 'title' : (['status', 'actions'].includes(column.key) ? column.key : 'field');
    return {
        ...column,
        onCell: (record, rowIndex) => ({
            ...column.onCell?.(record, rowIndex),
            'data-card': part,
            ...(part === 'field' && typeof column.title === 'string' ? { 'data-label': column.title } : {}),
        }),
    };
});

// A data table (Ant Design: sorting, fixed columns, row selection).
// columns: [{ key, title, dataIndex, render? }]; data: the rows; rowKey: the field that identifies a row.
// label names the table for screen readers (e.g. "Users").
// Wide tables scroll sideways inside their own box, which keyboard users can focus and scroll with the arrow keys.
// cards (default true): on phones (480px and narrower) the rows become cards instead of a table cut off at the
// screen's edge; false keeps the table (a short table of a few narrow columns).
// Paging is off: use PaginationHandler under the table with server-side pages (see README "Lists with pagination").
const Table = ({ columns, data, label, rowKey = 'id', loading = false, emptyText, cards = true, ...rest }) => {
    const texts = useUiTexts();

    return (
        // A focusable, named region: scrollable areas must be reachable by keyboard
        <div className={clsx(styles.scroll, cards && styles.cards)} role="region" aria-label={label} tabIndex={0}>
            <Suspense fallback={<div className={styles.loading}><Skeleton height="1.25rem" lines={6} /></div>}>
                <AntdTable
                    columns={cards ? cardColumns(columns) : columns}
                    dataSource={data}
                    rowKey={rowKey}
                    loading={loading}
                    pagination={false}
                    locale={{ emptyText: <EmptyState title={emptyText ?? texts.emptyTable} titleAs="p" /> }}
                    {...rest}
                />
            </Suspense>
        </div>
    );
};

export default Table;
