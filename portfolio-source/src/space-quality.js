// Render solid geometry directly into the antialiased output buffer. Soft
// plumes and near/far particle defocus belong to their own materials; a reduced
// scene target followed by blur erases the reference's sharp metal edges.
export function scenePixelRatio(width,height,deviceRatio=1,mobile=false,quality=1){
 const device=Math.min(deviceRatio,mobile?1.35:1.65);
 const budget=Math.sqrt((mobile?1_000_000:3_000_000)/Math.max(1,width*height));
 // Keep native CSS pixels until several slow windows in a row, or until
 // a large viewport alone would exceed the render budget.
 const floor=quality<.75?.82:1;
 return Math.min(device,budget,Math.max(floor,device*quality));
}
