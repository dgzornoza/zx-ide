import { SpriteChanges, SpriteDefinition, SpriteFrameChanges } from 'src/shared/models/spriteDefinition';

/** Edits that the sprite editor requests on a page's sprites; an index outside the list is ignored. */
export function useSpriteList(sprites: SpriteDefinition[]) {
  /** Applies the fields edited in the sprite editor to the sprite at the given index. */
  const updateSprite = (spriteIndex: number, changes: SpriteChanges) => {
    const sprite = sprites[spriteIndex];
    if (!sprite) return;
    Object.assign(sprite, changes);
  };

  /** Applies the coordinates edited in the sprite editor to one frame. */
  const updateSpriteFrame = (spriteIndex: number, frameIndex: number, changes: SpriteFrameChanges) => {
    const frame = sprites[spriteIndex]?.frames[frameIndex];
    if (!frame) return;
    Object.assign(frame, changes);
  };

  /** Removes one frame of the sprite at the given index. */
  const removeSpriteFrame = (spriteIndex: number, frameIndex: number) => {
    sprites[spriteIndex]?.frames.splice(frameIndex, 1);
  };

  return { updateSprite, updateSpriteFrame, removeSpriteFrame };
}
