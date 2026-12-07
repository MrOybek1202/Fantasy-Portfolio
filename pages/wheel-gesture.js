// Distinguish a fresh wheel intention from a burst's momentum tail.
export function createWheelGesture(){
  let previousTime=null,previousMagnitude=0,previousDirection=0,acceptedAt=-Infinity;
  return function accept(delta,now){
    const magnitude=Math.abs(delta),direction=Math.sign(delta);
    const idle=previousTime===null?Infinity:now-previousTime;
    const fresh=idle>160;
    const reversed=direction!==previousDirection&&now-acceptedAt>160;
    // Repeated wheel ticks must keep working after a completed transition,
    // while a decaying trackpad tail cannot start another gate.
    const continuing=now-acceptedAt>1220&&magnitude>=8&&magnitude>=previousMagnitude*.95;
    previousTime=now;previousMagnitude=magnitude;previousDirection=direction;
    if(!direction||!(fresh||reversed||continuing))return false;
    acceptedAt=now;return true;
  };
}
