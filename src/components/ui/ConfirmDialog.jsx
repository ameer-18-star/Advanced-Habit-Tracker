import Modal from './Modal'
import Button from './Button'

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Delete',
  danger = true,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size='sm'>
      <p className='text-slate-300 mb-6 leading-relaxed'>
        {message}
      </p>
      <div className='flex gap-3 justify-end'>
        <Button variant='secondary' onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          onClick={() => {
            onConfirm()
            onClose()
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}