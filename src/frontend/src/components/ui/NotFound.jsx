import React from 'react'
import AppButton from './AppButton'
import CenteredMessageCard from './CenteredMessageCard'

export default function NotFound({ message = 'Not found' }) {
  return (
    <CenteredMessageCard emoji="🧭" title={message} role="alert" action={<AppButton to="/" variant="outlined">Back to home</AppButton>}>
      It may have been removed, or the link is wrong.
    </CenteredMessageCard>
  )
}
