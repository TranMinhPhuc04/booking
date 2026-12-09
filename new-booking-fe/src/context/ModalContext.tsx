import React, { createContext, useContext, useState, type ReactNode } from 'react'
import { Modal as MuiModal, Box, Fade } from '@mui/material'
import { X } from 'feather-icons-react'
import { Button } from '@/components'

export interface ModalContent {
  title?: string
  content: ReactNode
  fullWidth?: boolean
  showCloseButton?: boolean
}

interface ModalContextType {
  isOpen: boolean
  modalContent: ModalContent | null
  openModal: (content: ModalContent) => void
  closeModal: () => void
}

const ModalContext = createContext<ModalContextType | undefined>(undefined)

export const useModal = () => {
  const context = useContext(ModalContext)
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider')
  }
  return context
}

interface ModalProviderProps {
  children: ReactNode
}

export const ModalProvider: React.FC<ModalProviderProps> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [modalContent, setModalContent] = useState<ModalContent | null>(null)

  const openModal = (content: ModalContent) => {
    setModalContent(content)
    setIsOpen(true)
  }

  const closeModal = () => {
    setIsOpen(false)
    setModalContent(null)
  }

  const value: ModalContextType = {
    isOpen,
    modalContent,
    openModal,
    closeModal
  }

  return (
    <ModalContext.Provider value={value}>
      {children}
      {/* Modal Component */}
      {isOpen && modalContent && (
        <MuiModal open={isOpen} onClose={closeModal} aria-labelledby='modal-title' aria-describedby='modal-description'>
          <Fade in={isOpen} timeout={300}>
            <Box
              sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '90%',
                maxWidth: '90%',
                bgcolor: 'background.paper',
                borderRadius: 2,
                boxShadow: 24,
                p: 0,
                outline: 'none'
              }}
            >
              {/* Header */}
              {(modalContent.title || modalContent.showCloseButton !== false) && (
                <div className='flex items-center justify-between px-4 pt-4'>
                  {modalContent.title && (
                    <h2 id='modal-title' className='text-lg font-semibold text-gray-900'>
                      {modalContent.title}
                    </h2>
                  )}
                  {modalContent.showCloseButton !== false && (
                    <Button
                      onClick={closeModal}
                      size='sm'
                      variant='outline'
                      className='!p-1 border-none min-w-0 h-8 w-8 ml-auto'
                    >
                      <X size={28} />
                    </Button>
                  )}
                </div>
              )}

              {/* Content */}
              <div className='px-4 pb-4'>{modalContent.content}</div>
            </Box>
          </Fade>
        </MuiModal>
      )}
    </ModalContext.Provider>
  )
}
