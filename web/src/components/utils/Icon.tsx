import { FontAwesomeIcon, type FontAwesomeIconProps } from '@fortawesome/react-fontawesome';

const Icon: React.FC<FontAwesomeIconProps> = (props) => <FontAwesomeIcon fixedWidth aria-hidden {...props} />;

export default Icon;
