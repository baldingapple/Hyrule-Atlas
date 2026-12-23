const avatars={
 compass:'M12 2L4 21l8-5 8 5z M12 2v14',
 sword:'M5 19l4-4m-4-4 8 8m-6-6L17 3h4v4L11 17M3 19l2 2',
 shield:'M12 2L3 6v5q1 7 9 11 8-4 9-11V6z M12 6v11m-5-7h10',
 bow:'M4 3q17 2 17 17L4 3zm1 16L20 4m-6 0h6v6',
 leaf:'M4 19Q0 5 21 3q-1 20-17 16z M2 22L16 8m-7 7v-5m0 5h6',
 crystal:'M12 2L4 9l8 13 8-13z M4 9h16M12 2L9 9l3 13 3-13z'
}
function avatarKey(key){return Object.hasOwn(avatars,key)?key:'compass'}
function avatarSvg(key){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+avatars[avatarKey(key)]+'"/></svg>'}
