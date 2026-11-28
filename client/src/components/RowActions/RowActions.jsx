import { FiMoreVertical } from 'react-icons/fi';
import { DropdownMenu, IconButton } from '@/components/ui';

// The "⋮" menu at the end of a table row. label names the button for screen readers ("Actions for Grace Hopper").
// items: DropdownMenu items ({ key, label, icon?, danger?, onClick }); leave out what this user may not do.
const RowActions = ({ label, items }) => (
    <DropdownMenu items={items}>
        <IconButton label={label} size="sm" icon={<FiMoreVertical aria-hidden="true" />} />
    </DropdownMenu>
);

export default RowActions;
