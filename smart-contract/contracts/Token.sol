// SPDX-License-Identifier: SEE LICENSE IN LICENSE
pragma solidity ^0.8.21;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract Token is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 10000000 * 10**18; // 1천만 토큰 최대 공급량

    constructor(string memory name, string memory symbol, uint256 initialSupply)
        ERC20(name, symbol)
        Ownable(msg.sender)
    {
        _mint(msg.sender, initialSupply * (10 ** uint256(decimals())));
    }

    /**
     * @dev 관리자만 토큰을 추가 발행할 수 있는 함수
     * @param to 토큰을 받을 주소
     * @param amount 발행할 토큰 양 (wei 단위)
     */
    function mint(address to, uint256 amount) public onlyOwner {
        require(totalSupply() + amount <= MAX_SUPPLY, "Max supply exceeded");
        _mint(to, amount);
    }

    /**
     * @dev 관리자만 토큰을 소각할 수 있는 함수
     * @param amount 소각할 토큰 양
     */
    function burn(uint256 amount) public onlyOwner {
        _burn(msg.sender, amount);
    }
}