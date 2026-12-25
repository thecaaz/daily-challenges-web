import React from 'react'
import PlayerAvatar from '../ui/PlayerAvatar'
import UserLink from '../ui/UserLink'
import ListRow from './ListRow'

const AVATAR_SIZE = 36

/** A `ListRow` for a user: their avatar and name linking to their profile; `badge` follows the name. */
export default function PersonRow({ userId, username, badge, secondary, children }) {
  return (
    <ListRow
      leading={<PlayerAvatar userId={userId} username={username} size={AVATAR_SIZE} />}
      title={<><UserLink userId={userId}>{username}</UserLink>{badge}</>}
      secondary={secondary}
    >
      {children}
    </ListRow>
  )
}
